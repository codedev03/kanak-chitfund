import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Users, Calendar, ArrowRight, Archive, RotateCcw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetGroupQueryKey } from "@workspace/api-client-react";
import type { ChitGroup } from "@workspace/api-client-react";

export default function ArchivedGroups() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: groups, isLoading, error, refetch } = useQuery<ChitGroup[]>({
    queryKey: ["/api/groups", "archived"],
    queryFn: async () => {
      const res = await fetch("/api/groups?status=archived");
      if (!res.ok) throw new Error("Failed to load archived groups");
      return res.json();
    },
  });

  const handleRestore = async (groupId: number, groupName: string) => {
    if (!confirm(`Restore "${groupName}" to active groups?`)) return;
    try {
      const res = await fetch(`/api/groups/${groupId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "active" }),
      });
      if (!res.ok) throw new Error("Failed to restore group");
      queryClient.invalidateQueries({ queryKey: ["/api/groups", "archived"] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(groupId) });
      toast({ title: "Group restored", description: `"${groupName}" is now active again.` });
      refetch();
    } catch {
      toast({ title: "Error", description: "Could not restore group.", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <Archive className="h-7 w-7 text-muted-foreground" />
            <h1 className="text-3xl font-serif font-bold text-foreground">Archived Groups</h1>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Archived groups and all their data are preserved here. Nothing is deleted.
          </p>
        </div>
        <Link href="/groups">
          <Button variant="outline">Back to Active Groups</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2].map((i) => (
            <Card key={i} className="animate-pulse opacity-60">
              <CardHeader className="h-20 bg-muted/50" />
              <CardContent className="py-4 space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
              <CardFooter className="h-14 bg-muted/20" />
            </Card>
          ))}
        </div>
      ) : error ? (
        <div className="bg-destructive/10 text-destructive p-4 rounded-md">
          Error loading archived groups.
        </div>
      ) : !groups || groups.length === 0 ? (
        <div className="text-center py-16 px-4 border border-dashed rounded-lg bg-card">
          <Archive className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-serif font-medium">No archived groups</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Groups you archive will appear here. Their data is always preserved.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {groups.map((group) => (
            <Card key={group.id} className="flex flex-col opacity-75 hover:opacity-90 transition-opacity border-dashed">
              <CardHeader className="pb-3 border-b border-border/50">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg font-serif text-muted-foreground">{group.name}</CardTitle>
                  <Badge variant="outline" className="text-muted-foreground border-muted-foreground/30">
                    Archived
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="py-4 flex-1 space-y-4">
                <div className="grid grid-cols-2 gap-y-4 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs uppercase tracking-wider block mb-1">Total Pool</span>
                    <span className="font-mono font-medium text-muted-foreground">{formatCurrency(group.total_amount)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs uppercase tracking-wider block mb-1">Per Member</span>
                    <span className="font-mono font-medium text-muted-foreground">{formatCurrency(group.contribution_amount)}/mo</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    <span>{group.member_count} members</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Started {formatDate(group.start_date)}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-muted-foreground">Progress at archive</span>
                    <span className="font-mono text-muted-foreground">{group.months_completed}/{group.duration_months} mo</span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-muted-foreground/40 h-full transition-all" 
                      style={{ width: `${(group.months_completed / group.duration_months) * 100}%` }}
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-3 pb-3 border-t border-border/50 bg-muted/20 flex gap-2">
                <Link href={`/groups/${group.id}`} className="flex-1">
                  <Button variant="ghost" className="w-full justify-between hover:bg-background text-muted-foreground">
                    View History
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-muted-foreground hover:text-foreground"
                  onClick={() => handleRestore(group.id, group.name)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </Layout>
  );
}
