import React from "react";
import { useParams, Link, useSearch, useLocation } from "wouter";
import { 
  useGetGroup, getGetGroupQueryKey,
  useGetCollectionStatus, getGetCollectionStatusQueryKey,
  useRecordContribution
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function GroupContributions() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const search = useSearch();
  const [, navigate] = useLocation();

  const monthParam = new URLSearchParams(search).get("month");
  const selectedMonth = monthParam ? parseInt(monthParam) : null;

  const { data: group } = useGetGroup(id, { 
    query: { enabled: !!id, queryKey: getGetGroupQueryKey(id) } 
  });

  React.useEffect(() => {
    if (group && selectedMonth === null) {
      const activeMonth = group.months_completed < group.duration_months
        ? group.months_completed + 1
        : group.duration_months;
      const defaultMonth = Math.max(1, activeMonth);
      navigate(`/groups/${id}/contributions?month=${defaultMonth}`, { replace: true } as never);
    }
  }, [group, selectedMonth, id]);

  const { data: collection, isLoading: collectionLoading } = useGetCollectionStatus(id, { 
    query: { 
      enabled: !!id && selectedMonth !== null,
      queryKey: [...getGetCollectionStatusQueryKey(id), selectedMonth],
      queryFn: async () => {
        const response = await fetch(`/api/groups/${id}/collection-status?month_number=${selectedMonth}`);
        if (!response.ok) throw new Error("Network response was not ok");
        return response.json();
      }
    } 
  });

  const recordContribution = useRecordContribution();

  const handleMarkPaid = (memberId: number, amount: number) => {
    if (selectedMonth === null) return;
    recordContribution.mutate({
      data: {
        group_id: id,
        member_id: memberId,
        month_number: selectedMonth,
        amount_paid: amount,
        paid_on: new Date().toISOString(),
        status: "paid"
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCollectionStatusQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(id) });
        toast({ title: "Payment recorded", description: "Contribution marked as paid." });
      },
      onError: (err) => {
        console.error("Failed to record contribution:", err);
        toast({ title: "Error", description: "Failed to record payment.", variant: "destructive" });
      }
    });
  };

  const handleMonthChange = (val: string) => {
    navigate(`/groups/${id}/contributions?month=${val}`);
  };

  if (!group || selectedMonth === null) {
    return (
      <Layout>
        <div className="animate-pulse space-y-4">
          <Skeleton className="h-10 w-48"/>
          <Skeleton className="h-64 w-full"/>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <Link href={`/groups/${id}`} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Ledger
        </Link>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Contributions</h1>
            <p className="text-muted-foreground mt-1 text-sm">Manage monthly payments for {group.name}</p>
          </div>
          
          <div className="flex items-center gap-3 bg-card p-1 rounded-md border shadow-sm">
            <span className="text-sm font-medium pl-3">Month:</span>
            <Select 
              value={selectedMonth.toString()} 
              onValueChange={handleMonthChange}
            >
              <SelectTrigger className="w-24 border-0 shadow-none focus:ring-0">
                <SelectValue placeholder="Select Month" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: group.duration_months }, (_, i) => i + 1).map(m => (
                  <SelectItem key={m} value={m.toString()}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {collectionLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-[400px] w-full" />
        </div>
      ) : collection ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-primary text-primary-foreground border-none">
              <CardContent className="p-6">
                <p className="text-sm font-medium opacity-80 uppercase tracking-wider mb-1">Total Collected</p>
                <p className="text-3xl font-bold font-mono">
                  {formatCurrency(collection.total_collected)}
                  <span className="text-base font-normal opacity-80 ml-2">/ {formatCurrency(collection.expected_total)}</span>
                </p>
                <div className="mt-4 w-full bg-primary-foreground/20 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-primary-foreground h-full transition-all" 
                    style={{ width: `${collection.expected_total > 0 ? (collection.total_collected / collection.expected_total) * 100 : 0}%` }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 flex flex-col justify-center h-full">
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Paid Members</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold font-mono">{collection.paid_count}</p>
                  <p className="text-muted-foreground text-sm">/ {collection.total_members}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 flex flex-col justify-center h-full">
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Pending Members</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold font-mono text-destructive">{collection.pending_count}</p>
                  <p className="text-muted-foreground text-sm">/ {collection.total_members}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Member Collection Status</CardTitle>
              <CardDescription>Month {selectedMonth} payment status</CardDescription>
            </CardHeader>
            <CardContent>
              {collection.members.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No members in this group.</div>
              ) : (
                <div className="border rounded-md divide-y">
                  {collection.members.map((member) => {
                    const isPaid = member.status === "paid";
                    
                    return (
                      <div key={member.member_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-4 hover:bg-muted/20 transition-colors">
                        <div className="flex items-center gap-3">
                          {isPaid ? (
                            <CheckCircle2 className="h-5 w-5 text-primary" />
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground/30" />
                          )}
                          <div>
                            <p className="font-medium text-sm">{member.member_name}</p>
                            {isPaid && member.paid_on && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Paid on {new Date(member.paid_on).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto pl-8 sm:pl-0">
                          <div className="font-mono font-medium text-sm">
                            {formatCurrency(isPaid ? member.amount_paid : group.contribution_amount)}
                          </div>
                          
                          {isPaid ? (
                            <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary pointer-events-none">
                              Paid
                            </Badge>
                          ) : (
                            <Button 
                              size="sm" 
                              onClick={() => handleMarkPaid(member.member_id, group.contribution_amount)}
                              disabled={recordContribution.isPending}
                            >
                              {recordContribution.isPending ? "Saving..." : "Mark Paid"}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">Failed to load collection data.</div>
      )}
    </Layout>
  );
}
