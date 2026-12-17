import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Props {
  payroll: any[];
  entityId: string;
  onRefresh: () => void;
}

const PayrollTab = ({ payroll, entityId, onRefresh }: Props) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    employee_name: '', employee_id: '', gross_salary: '', tax_withheld: '0', employer_tax: '0',
    net_salary: '', pay_date: new Date().toISOString().split('T')[0], description: '',
  });
  const { toast } = useToast();

  const calcNet = () => {
    const net = Number(form.gross_salary || 0) - Number(form.tax_withheld || 0);
    setForm(f => ({ ...f, net_salary: net.toString() }));
  };

  const handleCreate = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: {
        action: 'create_payroll', entity_id: entityId,
        ...form,
        gross_salary: Number(form.gross_salary),
        tax_withheld: Number(form.tax_withheld),
        employer_tax: Number(form.employer_tax),
        net_salary: Number(form.net_salary),
      },
    });
    if (error || data?.error) toast({ title: 'Error', variant: 'destructive' });
    else { toast({ title: 'Payroll Entry Created' }); setOpen(false); onRefresh(); }
    setLoading(false);
  };

  const totalGross = payroll.reduce((s, p) => s + Number(p.gross_salary), 0);
  const totalNet = payroll.reduce((s, p) => s + Number(p.net_salary), 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Payroll ({payroll.length})</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> New Payroll</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Payroll Entry</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Employee Name</Label><Input value={form.employee_name} onChange={e => setForm(f => ({ ...f, employee_name: e.target.value }))} /></div>
                <div><Label>Employee ID</Label><Input value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Gross Salary</Label><Input type="number" value={form.gross_salary} onChange={e => { setForm(f => ({ ...f, gross_salary: e.target.value })); }} onBlur={calcNet} /></div>
                <div><Label>Tax Withheld</Label><Input type="number" value={form.tax_withheld} onChange={e => setForm(f => ({ ...f, tax_withheld: e.target.value }))} onBlur={calcNet} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Employer Tax</Label><Input type="number" value={form.employer_tax} onChange={e => setForm(f => ({ ...f, employer_tax: e.target.value }))} /></div>
                <div><Label>Net Salary</Label><Input type="number" value={form.net_salary} onChange={e => setForm(f => ({ ...f, net_salary: e.target.value }))} /></div>
              </div>
              <div><Label>Pay Date</Label><Input type="date" value={form.pay_date} onChange={e => setForm(f => ({ ...f, pay_date: e.target.value }))} /></div>
              <div><Label>Description</Label><Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <Button onClick={handleCreate} disabled={loading || !form.employee_name || !form.gross_salary} className="w-full">
                {loading ? 'Creating...' : 'Create Payroll Entry'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Pay Date</TableHead>
              <TableHead>Gross</TableHead>
              <TableHead>Tax</TableHead>
              <TableHead>Net</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payroll.map((p: any) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.employee_name}</TableCell>
                <TableCell className="text-sm">{new Date(p.pay_date).toLocaleDateString()}</TableCell>
                <TableCell>${Number(p.gross_salary).toFixed(2)}</TableCell>
                <TableCell>${Number(p.tax_withheld).toFixed(2)}</TableCell>
                <TableCell className="font-medium">${Number(p.net_salary).toFixed(2)}</TableCell>
              </TableRow>
            ))}
            {payroll.length > 0 && (
              <TableRow className="font-bold border-t-2">
                <TableCell colSpan={2}>Total</TableCell>
                <TableCell>${totalGross.toFixed(2)}</TableCell>
                <TableCell></TableCell>
                <TableCell>${totalNet.toFixed(2)}</TableCell>
              </TableRow>
            )}
            {payroll.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No payroll entries</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default PayrollTab;
