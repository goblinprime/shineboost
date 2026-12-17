import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface Props {
  entityId: string;
}

const FinancialReportsTab = ({ entityId }: Props) => {
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [trialBalance, setTrialBalance] = useState<any[]>([]);
  const [incomeStatement, setIncomeStatement] = useState<any>(null);
  const [balanceSheet, setBalanceSheet] = useState<any>(null);
  const { toast } = useToast();

  const fetchTrialBalance = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: { action: 'trial_balance', entity_id: entityId, start_date: startDate, end_date: endDate },
    });
    if (error) toast({ title: 'Error', variant: 'destructive' });
    else setTrialBalance(data?.trial_balance || []);
    setLoading(false);
  };

  const fetchIncomeStatement = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: { action: 'income_statement', entity_id: entityId, start_date: startDate, end_date: endDate },
    });
    if (error) toast({ title: 'Error', variant: 'destructive' });
    else setIncomeStatement(data);
    setLoading(false);
  };

  const fetchBalanceSheet = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: { action: 'balance_sheet', entity_id: entityId, as_of_date: endDate },
    });
    if (error) toast({ title: 'Error', variant: 'destructive' });
    else setBalanceSheet(data);
    setLoading(false);
  };

  const tbTotalDebit = trialBalance.reduce((s, a) => s + a.total_debit, 0);
  const tbTotalCredit = trialBalance.reduce((s, a) => s + a.total_credit, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Financial Reports</CardTitle>
        <div className="flex items-center gap-3 pt-2">
          <div><Label className="text-xs">From</Label><Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-[150px]" /></div>
          <div><Label className="text-xs">To</Label><Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-[150px]" /></div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="trial_balance">
          <TabsList className="mb-4">
            <TabsTrigger value="trial_balance" onClick={fetchTrialBalance}>Trial Balance</TabsTrigger>
            <TabsTrigger value="income_statement" onClick={fetchIncomeStatement}>Income Statement</TabsTrigger>
            <TabsTrigger value="balance_sheet" onClick={fetchBalanceSheet}>Balance Sheet</TabsTrigger>
          </TabsList>

          <TabsContent value="trial_balance">
            {loading ? <p className="text-muted-foreground py-8 text-center">Loading...</p> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trialBalance.map((a: any) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono">{a.account_code}</TableCell>
                      <TableCell>{a.account_name}</TableCell>
                      <TableCell className="text-right">${a.total_debit.toFixed(2)}</TableCell>
                      <TableCell className="text-right">${a.total_credit.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {trialBalance.length > 0 && (
                    <TableRow className="font-bold border-t-2">
                      <TableCell colSpan={2}>Total</TableCell>
                      <TableCell className="text-right">${tbTotalDebit.toFixed(2)}</TableCell>
                      <TableCell className="text-right">${tbTotalCredit.toFixed(2)}</TableCell>
                    </TableRow>
                  )}
                  {trialBalance.length === 0 && (
                    <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">No posted entries in this period</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </TabsContent>

          <TabsContent value="income_statement">
            {!incomeStatement ? <p className="text-muted-foreground py-8 text-center">Click to generate</p> : (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-sm mb-2">Revenue</h3>
                  {incomeStatement.revenue?.map((a: any) => (
                    <div key={a.id} className="flex justify-between text-sm py-1 px-2"><span>{a.account_code} - {a.account_name}</span><span>${a.balance.toFixed(2)}</span></div>
                  ))}
                  <div className="flex justify-between font-medium border-t py-1 px-2"><span>Total Revenue</span><span>${incomeStatement.total_revenue?.toFixed(2)}</span></div>
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-2">Cost of Revenue</h3>
                  {incomeStatement.cost_of_revenue?.map((a: any) => (
                    <div key={a.id} className="flex justify-between text-sm py-1 px-2"><span>{a.account_code} - {a.account_name}</span><span>${a.balance.toFixed(2)}</span></div>
                  ))}
                  <div className="flex justify-between font-medium border-t py-1 px-2"><span>Gross Profit</span><span>${incomeStatement.gross_profit?.toFixed(2)}</span></div>
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-2">Operating Expenses</h3>
                  {incomeStatement.expenses?.map((a: any) => (
                    <div key={a.id} className="flex justify-between text-sm py-1 px-2"><span>{a.account_code} - {a.account_name}</span><span>${a.balance.toFixed(2)}</span></div>
                  ))}
                  <div className="flex justify-between font-medium border-t py-1 px-2"><span>Total Expenses</span><span>${incomeStatement.total_expenses?.toFixed(2)}</span></div>
                </div>
                <div className={cn("flex justify-between font-bold text-lg border-t-2 py-2 px-2", incomeStatement.net_income >= 0 ? 'text-green-700' : 'text-destructive')}>
                  <span>Net Income</span><span>${incomeStatement.net_income?.toFixed(2)}</span>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="balance_sheet">
            {!balanceSheet ? <p className="text-muted-foreground py-8 text-center">Click to generate</p> : (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-sm mb-2">Assets</h3>
                  {balanceSheet.assets?.map((a: any) => (
                    <div key={a.id} className="flex justify-between text-sm py-1 px-2"><span>{a.account_code} - {a.account_name}</span><span>${a.balance.toFixed(2)}</span></div>
                  ))}
                  <div className="flex justify-between font-medium border-t py-1 px-2"><span>Total Assets</span><span>${balanceSheet.total_assets?.toFixed(2)}</span></div>
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-2">Liabilities</h3>
                  {balanceSheet.liabilities?.map((a: any) => (
                    <div key={a.id} className="flex justify-between text-sm py-1 px-2"><span>{a.account_code} - {a.account_name}</span><span>${a.balance.toFixed(2)}</span></div>
                  ))}
                  <div className="flex justify-between font-medium border-t py-1 px-2"><span>Total Liabilities</span><span>${balanceSheet.total_liabilities?.toFixed(2)}</span></div>
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-2">Equity</h3>
                  {balanceSheet.equity?.map((a: any) => (
                    <div key={a.id} className="flex justify-between text-sm py-1 px-2"><span>{a.account_code} - {a.account_name}</span><span>${a.balance.toFixed(2)}</span></div>
                  ))}
                  <div className="flex justify-between font-medium border-t py-1 px-2"><span>Total Equity</span><span>${balanceSheet.total_equity?.toFixed(2)}</span></div>
                </div>
                <div className={cn("flex justify-between font-bold text-lg border-t-2 py-2 px-2", balanceSheet.balanced ? 'text-green-700' : 'text-destructive')}>
                  <span>{balanceSheet.balanced ? '✓ Balanced' : '✗ Unbalanced'}</span>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default FinancialReportsTab;
