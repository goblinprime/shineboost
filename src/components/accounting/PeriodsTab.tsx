import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Plus, Lock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Props {
  periods: any[];
  entityId: string;
  onRefresh: () => void;
}

const PeriodsTab = ({ periods, entityId, onRefresh }: Props) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ period_name: '', period_start: '', period_end: '' });
  const { toast } = useToast();

  const handleCreate = async () => {
    setLoading(true);
    const { error } = await supabase.functions.invoke('accounting', {
      body: { action: 'create_period', entity_id: entityId, ...form },
    });
    if (error) toast({ title: 'Error', variant: 'destructive' });
    else { toast({ title: 'Period Created' }); setOpen(false); onRefresh(); }
    setLoading(false);
  };

  const closePeriod = async (id: string) => {
    if (!confirm('Close this period? No new entries can be posted.')) return;
    const { error } = await supabase.functions.invoke('accounting', {
      body: { action: 'close_period', period_id: id },
    });
    if (error) toast({ title: 'Error', variant: 'destructive' });
    else { toast({ title: 'Period Closed' }); onRefresh(); }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Accounting Periods ({periods.length})</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> New Period</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Accounting Period</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Period Name</Label><Input value={form.period_name} onChange={e => setForm(f => ({ ...f, period_name: e.target.value }))} placeholder="e.g. Q1 2026" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Start</Label><Input type="date" value={form.period_start} onChange={e => setForm(f => ({ ...f, period_start: e.target.value }))} /></div>
                <div><Label>End</Label><Input type="date" value={form.period_end} onChange={e => setForm(f => ({ ...f, period_end: e.target.value }))} /></div>
              </div>
              <Button onClick={handleCreate} disabled={loading || !form.period_name || !form.period_start || !form.period_end} className="w-full">
                {loading ? 'Creating...' : 'Create Period'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Period</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>End</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {periods.map((p: any) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.period_name}</TableCell>
                <TableCell className="text-sm">{new Date(p.period_start).toLocaleDateString()}</TableCell>
                <TableCell className="text-sm">{new Date(p.period_end).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Badge variant={p.is_closed ? 'secondary' : 'default'}>
                    {p.is_closed ? '🔒 Closed' : '🟢 Open'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {!p.is_closed && (
                    <Button size="sm" variant="outline" onClick={() => closePeriod(p.id)} className="gap-1">
                      <Lock className="h-3 w-3" /> Close
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {periods.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No periods</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default PeriodsTab;
