import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Shield, ArrowLeft, Search, ShieldCheck, Flag, FileText, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const TX_TYPES = ['ALL', 'BLOCKCHAIN', 'BANK_TRANSFER', 'MANUAL_ADJUSTMENT', 'PROMOTIONAL_CREDIT', 'REFUND', 'INTERNAL_TRANSFER'];
const PAYMENT_TYPES = ['ALL', 'CRYPTO', 'BNB', 'USDT', 'BANK', 'MANUAL'];

const TransactionHistoryPage = () => {
  const { user, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [txType, setTxType] = useState('ALL');
  const [paymentType, setPaymentType] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [fetching, setFetching] = useState(false);
  const [selectedTx, setSelectedTx] = useState<any>(null);
  const [flagReason, setFlagReason] = useState('');
  const [noteText, setNoteText] = useState('');
  const [integrityResult, setIntegrityResult] = useState<any>(null);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    const checkAdmin = async () => {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin');
      setIsAdmin(!!data && data.length > 0);
      setChecking(false);
    };
    checkAdmin();
  }, [user]);

  useEffect(() => {
    if (isAdmin) fetchTransactions();
  }, [isAdmin, page]);

  const fetchTransactions = async () => {
    setFetching(true);
    const body: any = { action: 'get_transactions', page, per_page: 50 };
    if (search) body.search = search;
    if (txType !== 'ALL') body.transaction_type = txType;
    if (paymentType !== 'ALL') body.payment_type = paymentType;
    if (dateFrom) body.date_from = dateFrom;
    if (dateTo) body.date_to = dateTo;

    const { data, error } = await supabase.functions.invoke('ledger', { body });
    if (data?.transactions) {
      setTransactions(data.transactions);
      setTotal(data.total || 0);
    }
    setFetching(false);
  };

  const handleSearch = () => {
    setPage(1);
    fetchTransactions();
  };

  const handleFlag = async () => {
    if (!selectedTx || !flagReason) return;
    await supabase.functions.invoke('ledger', {
      body: {
        action: 'admin_action',
        admin_user_id: user?.id,
        admin_email: user?.email,
        action_type: 'FLAG',
        target_transaction_id: selectedTx.transaction_id,
        reason: flagReason,
      },
    });
    toast({ title: 'Transaction flagged' });
    setFlagReason('');
    setSelectedTx(null);
  };

  const handleNote = async () => {
    if (!selectedTx || !noteText) return;
    await supabase.functions.invoke('ledger', {
      body: {
        action: 'admin_action',
        admin_user_id: user?.id,
        admin_email: user?.email,
        action_type: 'NOTE',
        target_transaction_id: selectedTx.transaction_id,
        reason: noteText,
      },
    });
    toast({ title: 'Note added' });
    setNoteText('');
  };

  const handleVerifyIntegrity = async () => {
    const { data } = await supabase.functions.invoke('ledger', { body: { action: 'verify_integrity' } });
    setIntegrityResult(data);
    toast({
      title: data?.valid ? 'Ledger Integrity Verified ✓' : 'Integrity Check Failed ✗',
      variant: data?.valid ? 'default' : 'destructive',
    });
  };

  const exportCSV = () => {
    if (!transactions.length) return;
    const headers = ['Date', 'Transaction ID', 'Username', 'Wallet', 'Amount', 'Token', 'Type', 'TX Hash', 'Status'];
    const rows = transactions.map(t => [
      new Date(t.created_at).toISOString(),
      t.transaction_id,
      t.username || '',
      t.wallet_address || '',
      t.amount,
      t.token_symbol || '',
      t.transaction_type,
      t.tx_hash || '',
      t.status,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  if (loading || checking) return null;
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Access Denied</h2>
            <p className="text-muted-foreground mb-4">Admin privileges required.</p>
            <Link to="/dashboard"><Button>Back to Dashboard</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPages = Math.ceil(total / 50);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Crown className="h-6 w-6 text-primary" />
            <span className="font-display text-xl font-bold">SponsorHub</span>
            <Badge variant="outline" className="ml-2">Transaction Ledger</Badge>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={handleVerifyIntegrity} className="gap-1">
              <ShieldCheck className="h-4 w-4" /> Verify Integrity
            </Button>
            <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Link to="/admin">
              <Button variant="ghost" size="sm" className="gap-1"><ArrowLeft className="h-4 w-4" /> Admin</Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold mb-6">Transaction History</h1>

        {integrityResult && (
          <Card className={`mb-4 ${integrityResult.valid ? 'border-green-500/50' : 'border-destructive/50'}`}>
            <CardContent className="py-3 flex items-center gap-3">
              <ShieldCheck className={`h-5 w-5 ${integrityResult.valid ? 'text-green-600' : 'text-destructive'}`} />
              <span className="text-sm">
                {integrityResult.valid
                  ? `Ledger integrity verified — ${integrityResult.total_checked} records checked`
                  : `Chain broken at transaction: ${integrityResult.broken_at}`}
              </span>
            </CardContent>
          </Card>
        )}

        {/* Search & Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
              <div className="md:col-span-2">
                <Input
                  placeholder="Search username, tx hash, wallet, order ID..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <Select value={txType} onValueChange={setTxType}>
                <SelectTrigger><SelectValue placeholder="Tx Type" /></SelectTrigger>
                <SelectContent>
                  {TX_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={paymentType} onValueChange={setPaymentType}>
                <SelectTrigger><SelectValue placeholder="Payment Type" /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From" />
              <Button onClick={handleSearch} className="gap-1">
                <Search className="h-4 w-4" /> Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Transactions ({total})</span>
              <span className="text-sm text-muted-foreground font-normal">
                Page {page} of {totalPages || 1}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Username</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Token</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>TX Hash</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map(tx => (
                    <TableRow key={tx.id}>
                      <TableCell className="text-xs">{new Date(tx.created_at).toLocaleString()}</TableCell>
                      <TableCell className="text-sm">{tx.username || '—'}</TableCell>
                      <TableCell className="font-mono text-sm">{Number(tx.amount).toFixed(2)}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{tx.token_symbol || tx.payment_type}</Badge></TableCell>
                      <TableCell><Badge variant="secondary" className="text-xs">{tx.transaction_type}</Badge></TableCell>
                      <TableCell className="text-xs font-mono max-w-[120px] truncate">
                        {tx.tx_hash ? (
                          <a href={`https://bscscan.com/tx/${tx.tx_hash}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                            {tx.tx_hash.slice(0, 10)}...
                          </a>
                        ) : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={tx.status === 'confirmed' ? 'default' : 'secondary'} className="text-xs">
                          {tx.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setSelectedTx(tx)} title="Details">
                            <FileText className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => { setSelectedTx(tx); setFlagReason(''); }} title="Flag">
                            <Flag className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!transactions.length && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                        {fetching ? 'Loading...' : 'No transactions found'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transaction Detail Dialog */}
      <Dialog open={!!selectedTx} onOpenChange={open => !open && setSelectedTx(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
          </DialogHeader>
          {selectedTx && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-muted-foreground">ID:</span> <span className="font-mono text-xs">{selectedTx.transaction_id}</span></div>
                <div><span className="text-muted-foreground">Date:</span> {new Date(selectedTx.created_at).toLocaleString()}</div>
                <div><span className="text-muted-foreground">Username:</span> {selectedTx.username || '—'}</div>
                <div><span className="text-muted-foreground">Beneficiary:</span> {selectedTx.beneficiary_username || '—'}</div>
                <div><span className="text-muted-foreground">Wallet:</span> <span className="font-mono text-xs">{selectedTx.wallet_address || '—'}</span></div>
                <div><span className="text-muted-foreground">Amount:</span> {Number(selectedTx.amount).toFixed(4)} {selectedTx.token_symbol}</div>
                <div><span className="text-muted-foreground">Type:</span> {selectedTx.transaction_type}</div>
                <div><span className="text-muted-foreground">Payment:</span> {selectedTx.payment_type}</div>
                <div><span className="text-muted-foreground">Network:</span> {selectedTx.network}</div>
                <div><span className="text-muted-foreground">Status:</span> {selectedTx.status}</div>
                {selectedTx.tx_hash && (
                  <div className="col-span-2">
                    <span className="text-muted-foreground">TX Hash:</span>{' '}
                    <a href={`https://bscscan.com/tx/${selectedTx.tx_hash}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-mono text-xs">
                      {selectedTx.tx_hash}
                    </a>
                  </div>
                )}
                <div className="col-span-2">
                  <span className="text-muted-foreground">Record Hash:</span> <span className="font-mono text-xs break-all">{selectedTx.record_hash}</span>
                </div>
              </div>

              <div className="border-t pt-3 space-y-3">
                <div>
                  <Label>Flag Transaction</Label>
                  <Textarea value={flagReason} onChange={e => setFlagReason(e.target.value)} placeholder="Reason for flagging..." className="mt-1" />
                  <Button size="sm" onClick={handleFlag} disabled={!flagReason} className="mt-2 gap-1">
                    <Flag className="h-3 w-3" /> Flag
                  </Button>
                </div>
                <div>
                  <Label>Add Note</Label>
                  <Textarea value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="Admin note..." className="mt-1" />
                  <Button size="sm" onClick={handleNote} disabled={!noteText} className="mt-2 gap-1">
                    <FileText className="h-3 w-3" /> Add Note
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TransactionHistoryPage;
