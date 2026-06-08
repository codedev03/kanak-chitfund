import React from "react";
import { useParams, Link } from "wouter";
import { 
  useGetGroup, getGetGroupQueryKey,
  useListGroupAuctions, getListGroupAuctionsQueryKey,
  useListGroupMembers, getListGroupMembersQueryKey,
  useRecordAuction
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, Trophy, CalendarDays } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function GroupAuctions() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: group } = useGetGroup(id, { 
    query: { enabled: !!id, queryKey: getGetGroupQueryKey(id) } 
  });
  
  const { data: auctions, isLoading: auctionsLoading } = useListGroupAuctions(id, {
    query: { enabled: !!id, queryKey: getListGroupAuctionsQueryKey(id) }
  });

  const { data: members } = useListGroupMembers(id, {
    query: { enabled: !!id, queryKey: getListGroupMembersQueryKey(id) }
  });

  const recordAuction = useRecordAuction();

  const [isAddOpen, setIsAddOpen] = React.useState(false);
  const [winnerId, setWinnerId] = React.useState<string>("");
  const [auctionAmount, setAuctionAmount] = React.useState<string>("");
  const [notes, setNotes] = React.useState("");

  // Next month number is usually the number of existing auctions + 1
  const nextMonthNumber = auctions ? auctions.length + 1 : 1;

  const handleRecordAuction = () => {
    if (!winnerId || !auctionAmount) return;

    recordAuction.mutate({
      groupId: id,
      data: {
        month_number: nextMonthNumber,
        winner_id: parseInt(winnerId),
        auction_amount: parseInt(auctionAmount),
        date: new Date().toISOString(),
        notes: notes || null
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupAuctionsQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(id) });
        // Also invalidate members since their has_won status changed
        setIsAddOpen(false);
        setWinnerId("");
        setAuctionAmount("");
        setNotes("");
        toast({ title: "Auction recorded", description: "The auction result has been saved." });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to record auction.", variant: "destructive" });
      }
    });
  };

  const eligibleMembers = members?.filter(m => !m.has_won) || [];

  if (!group) return <Layout><div className="animate-pulse space-y-4"><Skeleton className="h-10 w-48"/><Skeleton className="h-64 w-full"/></div></Layout>;

  return (
    <Layout>
      <div className="mb-6">
        <Link href={`/groups/${id}`} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Ledger
        </Link>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Auctions & Draws</h1>
            <p className="text-muted-foreground mt-1 text-sm">Record monthly winners and bid amounts for {group.name}</p>
          </div>
          
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button disabled={nextMonthNumber > group.duration_months}>
                Record Month {nextMonthNumber} Auction
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record Auction Result</DialogTitle>
                <DialogDescription>Record the winner and bid amount for Month {nextMonthNumber}.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Winner</Label>
                  <Select value={winnerId} onValueChange={setWinnerId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select the winning member" />
                    </SelectTrigger>
                    <SelectContent>
                      {eligibleMembers.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground text-center">No eligible members found.</div>
                      ) : (
                        eligibleMembers.map(m => (
                          <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Auction Amount (Bid)</Label>
                  <Input 
                    type="number" 
                    value={auctionAmount} 
                    onChange={e => setAuctionAmount(e.target.value)} 
                    placeholder="e.g. 15000"
                  />
                  <p className="text-xs text-muted-foreground">The amount the winner bids to take the pot. Prize money will be: {formatCurrency(group.total_amount - (parseInt(auctionAmount) || 0))}</p>
                </div>

                <div className="space-y-2">
                  <Label>Notes (Optional)</Label>
                  <Textarea 
                    value={notes} 
                    onChange={e => setNotes(e.target.value)} 
                    placeholder="Any additional details"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                <Button onClick={handleRecordAuction} disabled={!winnerId || !auctionAmount || recordAuction.isPending}>
                  {recordAuction.isPending ? "Saving..." : "Record Result"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {auctionsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : auctions && auctions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {auctions.map((auction) => {
            const prizeMoney = group.total_amount - auction.auction_amount;
            const dividendPerMember = auction.auction_amount / group.member_count;

            return (
              <Card key={auction.id} className="overflow-hidden border-l-4 border-l-primary relative">
                <CardHeader className="bg-muted/30 pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-amber-500" />
                        Month {auction.month_number} Winner
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                        <CalendarDays className="h-3 w-3" />
                        {formatDate(auction.date)}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-sm">{auction.winner_name}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Bid Amount</p>
                      <p className="font-mono font-medium text-destructive">{formatCurrency(auction.auction_amount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Prize Money</p>
                      <p className="font-mono font-bold text-primary">{formatCurrency(prizeMoney)}</p>
                    </div>
                    <div className="col-span-2 pt-2 border-t mt-1">
                      <p className="text-xs text-muted-foreground mb-1 flex justify-between">
                        <span>Dividend to each member:</span>
                        <span className="font-mono font-medium text-foreground">{formatCurrency(dividendPerMember)}</span>
                      </p>
                    </div>
                  </div>
                  {auction.notes && (
                    <div className="mt-4 pt-3 border-t text-xs text-muted-foreground italic">
                      {auction.notes}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Trophy className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-serif font-medium text-foreground">No auctions recorded</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">Record the first auction result when the draw happens to track winners and dividends.</p>
          </CardContent>
        </Card>
      )}
    </Layout>
  );
}