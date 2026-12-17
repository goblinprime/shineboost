import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-blue-100 text-blue-800',
  paid: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

interface Props {
  invoices: any[];
  entityId: string;
  onRefresh: () => void;
}

const VendorInvoicesTab = ({ invoices, entityId, onRefresh }: Props) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    vendor_name: '', invoice_number: '', invoice_date: new Date().toISOString().split('T')[0],
    due_date: '', amount: '', currency: 'USD', description: '',
  });
  const { toast } = useToast();

  const handleCreate = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: { action: 'create_vendor_invoice', entity_id: entityId, ...form, amount: Number(form.amount) },
    });
    if (error || data?.error) toast({ title: 'Error', variant: 'destructive' });
    else { toast({ title: 'Invoice Created' }); setOpen(false); onRefresh(); }
    setLoading(false);
  };

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.functions.invoke('accounting', {
      body: { action: 'update_invoice_status', invoice_id: id, status },
    });
    if (error) toast({ title: 'Error', variant: 'destructive' });
    else { toast({ title: `Invoice ${status}` }); onRefresh(); }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Vendor Invoices ({invoices.length})</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> New Invoice</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Vendor Invoice</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Vendor Name</Label><Input value={form.vendor_name} onChange={e => setForm(f => ({ ...f, vendor_name: e.target.value }))} /></div>
              <div><Label>Invoice #</Label><Input value={form.invoice_number} onChange={e => setForm(f => ({ ...f, invoice_number: e.target.value }))} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Invoice Date</Label><Input type="date" value={form.invoice_date} onChange={e => setForm(f => ({ ...f, invoice_date: e.target.value }))} /></div>
                <div><Label>Due Date</Label><Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Amount</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} /></div>
                <div><Label>Currency</Label><Input value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))} /></div>
              </div>
              <div><Label>Description</Label><Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <Button onClick={handleCreate} disabled={loading || !form.vendor_name || !form.amount} className="w-full">
                {loading ? 'Creating...' : 'Create Invoice'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendor</TableHead>
              <TableHead>Invoice #</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((inv: any) => (
              <TableRow key={inv.id}>
                <TableCell className="font-medium">{inv.vendor_name}</TableCell>
                <TableCell className="font-mono text-xs">{inv.invoice_number}</TableCell>
                <TableCell>${Number(inv.amount).toFixed(2)} {inv.currency}</TableCell>
                <TableCell className="text-sm">{new Date(inv.due_date).toLocaleDateString()}</TableCell>
                <TableCell><Badge className={cn(statusColors[inv.status])}>{inv.status}</Badge></TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {inv.status === 'pending' && <Button size="sm" variant="outline" onClick={() => updateStatus(inv.id, 'approved')}>Approve</Button>}
                    {inv.status === 'approved' && <Button size="sm" variant="outline" onClick={() => updateStatus(inv.id, 'paid')}>Mark Paid</Button>}
                    {inv.status !== 'cancelled' && inv.status !== 'paid' && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => updateStatus(inv.id, 'cancelled')}>Cancel</Button>}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {invoices.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No invoices</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default VendorInvoicesTab;
