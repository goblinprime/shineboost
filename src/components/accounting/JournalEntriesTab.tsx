import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Plus, RotateCcw, CheckCircle, ArrowUpCircle, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  submitted: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-blue-100 text-blue-800',
  posted: 'bg-green-100 text-green-800',
  reversed: 'bg-red-100 text-red-800',
};

interface Props {
  entries: any[];
  accounts: any[];
  entityId: string;
  onRefresh: () => void;
}

const JournalEntriesTab = ({ entries, accounts, entityId, onRefresh }: Props) => {
  const [open, setOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [selectedLines, setSelectedLines] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [description, setDescription] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [lines, setLines] = useState<{ account_id: string; description: string; debit: string; credit: string }[]>([
    { account_id: '', description: '', debit: '', credit: '' },
    { account_id: '', description: '', debit: '', credit: '' },
  ]);
  const { toast } = useToast();

  const filtered = statusFilter === 'all' ? entries : entries.filter(e => e.status === statusFilter);

  const addLine = () => setLines(l => [...l, { account_id: '', description: '', debit: '', credit: '' }]);
  const updateLine = (idx: number, field: string, value: string) => {
    setLines(l => l.map((line, i) => i === idx ? { ...line, [field]: value } : line));
  };
  const removeLine = (idx: number) => setLines(l => l.filter((_, i) => i !== idx));

  const totalDebit = lines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + Number(l.credit || 0), 0);

  const handleCreate = async () => {
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      toast({ title: 'Error', description: 'Debits must equal credits', variant: 'destructive' });
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: {
        action: 'create_journal_entry',
        entity_id: entityId,
        description,
        entry_date: entryDate,
        lines: lines.filter(l => l.account_id && (Number(l.debit) > 0 || Number(l.credit) > 0)),
      },
    });
    if (error || data?.error) {
      toast({ title: 'Error', description: data?.error || 'Failed', variant: 'destructive' });
    } else {
      toast({ title: 'Journal Entry Created' });
      setOpen(false);
      setDescription('');
      setLines([{ account_id: '', description: '', debit: '', credit: '' }, { account_id: '', description: '', debit: '', credit: '' }]);
      onRefresh();
    }
    setLoading(false);
  };

  const handleStatusChange = async (entryId: string, newStatus: string) => {
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: { action: 'update_entry_status', entry_id: entryId, new_status: newStatus },
    });
    if (error || data?.error) {
      toast({ title: 'Error', description: data?.error || 'Failed', variant: 'destructive' });
    } else {
      toast({ title: `Entry ${newStatus}` });
      onRefresh();
    }
  };

  const handleReverse = async (entryId: string) => {
    if (!confirm('Create a reversal entry?')) return;
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: { action: 'reverse_entry', entry_id: entryId },
    });
    if (error || data?.error) {
      toast({ title: 'Error', description: data?.error || 'Failed', variant: 'destructive' });
    } else {
      toast({ title: 'Entry Reversed' });
      onRefresh();
    }
  };

  const viewLines = async (entry: any) => {
    setSelectedEntry(entry);
    const { data } = await supabase.functions.invoke('accounting', {
      body: { action: 'get_journal_lines', journal_entry_id: entry.id },
    });
    setSelectedLines(data?.lines || []);
    setDetailOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Journal Entries ({filtered.length})</CardTitle>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="posted">Posted</SelectItem>
                <SelectItem value="reversed">Reversed</SelectItem>
              </SelectContent>
            </Select>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> New Entry</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader><DialogTitle>New Journal Entry</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Date</Label><Input type="date" value={entryDate} onChange={e => setEntryDate(e.target.value)} /></div>
                    <div><Label>Description</Label><Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Entry description" /></div>
                  </div>
                  <div className="space-y-2">
                    <Label>Lines</Label>
                    {lines.map((line, idx) => (
                      <div key={idx} className="grid grid-cols-[1fr_1fr_100px_100px_40px] gap-2 items-end">
                        <Select value={line.account_id} onValueChange={v => updateLine(idx, 'account_id', v)}>
                          <SelectTrigger className="text-xs"><SelectValue placeholder="Account" /></SelectTrigger>
                          <SelectContent>
                            {accounts.map(a => (
                              <SelectItem key={a.id} value={a.id} className="text-xs">{a.account_code} - {a.account_name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input className="text-xs" placeholder="Memo" value={line.description} onChange={e => updateLine(idx, 'description', e.target.value)} />
                        <Input type="number" className="text-xs" placeholder="Debit" value={line.debit} onChange={e => updateLine(idx, 'debit', e.target.value)} />
                        <Input type="number" className="text-xs" placeholder="Credit" value={line.credit} onChange={e => updateLine(idx, 'credit', e.target.value)} />
                        <Button variant="ghost" size="sm" onClick={() => removeLine(idx)} disabled={lines.length <= 2}>×</Button>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" onClick={addLine}>+ Add Line</Button>
                    <div className="flex justify-end gap-4 text-sm font-medium">
                      <span>Debit: ${totalDebit.toFixed(2)}</span>
                      <span>Credit: ${totalCredit.toFixed(2)}</span>
                      <span className={cn(Math.abs(totalDebit - totalCredit) < 0.01 ? 'text-green-600' : 'text-destructive')}>
                        {Math.abs(totalDebit - totalCredit) < 0.01 ? '✓ Balanced' : '✗ Unbalanced'}
                      </span>
                    </div>
                  </div>
                  <Button onClick={handleCreate} disabled={loading || !description || Math.abs(totalDebit - totalCredit) > 0.01} className="w-full">
                    {loading ? 'Creating...' : 'Create Entry'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Entry #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Debit</TableHead>
                <TableHead>Credit</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((e: any) => (
                <TableRow key={e.id}>
                  <TableCell className="font-mono text-xs">{e.entry_number}</TableCell>
                  <TableCell className="text-sm">{new Date(e.entry_date).toLocaleDateString()}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{e.description}</TableCell>
                  <TableCell>${Number(e.total_debit).toFixed(2)}</TableCell>
                  <TableCell>${Number(e.total_credit).toFixed(2)}</TableCell>
                  <TableCell><Badge className={cn(statusColors[e.status])}>{e.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => viewLines(e)} title="View Lines"><Eye className="h-3 w-3" /></Button>
                      {e.status === 'draft' && (
                        <Button variant="ghost" size="sm" onClick={() => handleStatusChange(e.id, 'submitted')} title="Submit"><ArrowUpCircle className="h-3 w-3" /></Button>
                      )}
                      {e.status === 'submitted' && (
                        <Button variant="ghost" size="sm" onClick={() => handleStatusChange(e.id, 'approved')} title="Approve" className="text-green-700"><CheckCircle className="h-3 w-3" /></Button>
                      )}
                      {e.status === 'approved' && (
                        <Button variant="ghost" size="sm" onClick={() => handleStatusChange(e.id, 'posted')} title="Post" className="text-primary"><CheckCircle className="h-3 w-3" /></Button>
                      )}
                      {e.status === 'posted' && (
                        <Button variant="ghost" size="sm" onClick={() => handleReverse(e.id)} title="Reverse" className="text-destructive"><RotateCcw className="h-3 w-3" /></Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No entries</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Entry: {selectedEntry?.entry_number}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground mb-3">{selectedEntry?.description}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Account</TableHead>
                <TableHead>Memo</TableHead>
                <TableHead>Debit</TableHead>
                <TableHead>Credit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {selectedLines.map((l: any) => (
                <TableRow key={l.id}>
                  <TableCell className="text-xs">{l.chart_of_accounts?.account_code} - {l.chart_of_accounts?.account_name}</TableCell>
                  <TableCell className="text-xs">{l.description}</TableCell>
                  <TableCell>{Number(l.debit) > 0 ? `$${Number(l.debit).toFixed(2)}` : ''}</TableCell>
                  <TableCell>{Number(l.credit) > 0 ? `$${Number(l.credit).toFixed(2)}` : ''}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default JournalEntriesTab;
