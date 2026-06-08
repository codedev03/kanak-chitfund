import React from "react";
import { useParams, Link, useLocation } from "wouter";
import { 
  useGetGroup, getGetGroupQueryKey,
  useListGroupMembers, getListGroupMembersQueryKey,
  useGetCollectionStatus, getGetCollectionStatusQueryKey,
  useAddGroupMember, useRemoveGroupMember,
  useUpdateGroup
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, Users, Calendar, Gavel, HandCoins, UserPlus, Trophy, Trash2, Archive, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function GroupDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: group, isLoading: groupLoading } = useGetGroup(id, { 
    query: { enabled: !!id, queryKey: getGetGroupQueryKey(id) } 
  });
  
  const { data: members, isLoading: membersLoading } = useListGroupMembers(id, { 
    query: { enabled: !!id, queryKey: getListGroupMembersQueryKey(id) } 
  });

  const { data: collectionStatus } = useGetCollectionStatus(id, {
    query: {
      enabled: !!id,
      queryKey: getGetCollectionStatusQueryKey(id),
      queryFn: async () => {
        const response = await fetch(`/api/groups/${id}/collection-status`);
        if (!response.ok) throw new Error("Failed to fetch collection status");
        return response.json();
      },
    },
  });

  const paymentStatusByMember = React.useMemo(() => {
    const map: Record<number, string> = {};
    collectionStatus?.members?.forEach((m: { member_id: number; status: string }) => {
      map[m.member_id] = m.status;
    });
    return map;
  }, [collectionStatus]);

  const addMember = useAddGroupMember();
  const removeMember = useRemoveGroupMember();
  const updateGroup = useUpdateGroup();

  const [newMemberName, setNewMemberName] = React.useState("");
  const [newMemberPhone, setNewMemberPhone] = React.useState("");
  const [isAddOpen, setIsAddOpen] = React.useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = React.useState(false);

  const handleAddMember = () => {
    if (!newMemberName.trim()) return;

    addMember.mutate({ 
      groupId: id, 
      data: { name: newMemberName, phone: newMemberPhone } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupMembersQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetCollectionStatusQueryKey(id) });
        setNewMemberName("");
        setNewMemberPhone("");
        setIsAddOpen(false);
        toast({ title: "Member added", description: "Member has been successfully added to the group." });
      },
      onError: () => {
        toast({ title: "Error", description: "Could not add member.", variant: "destructive" });
      }
    });
  };

  const handleRemoveMember = (memberId: number) => {
    if (!confirm("Are you sure you want to remove this member?")) return;

    removeMember.mutate({ groupId: id, memberId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupMembersQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetCollectionStatusQueryKey(id) });
        toast({ title: "Member removed" });
      },
      onError: () => {
        toast({ title: "Error", description: "Could not remove member.", variant: "destructive" });
      }
    });
  };

  const handleArchive = () => {
    updateGroup.mutate({ groupId: id, data: { status: "archived" } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
        setIsArchiveOpen(false);
        toast({ title: "Group archived", description: "All data is preserved in Archived Groups." });
        setLocation("/groups");
      },
      onError: () => {
        toast({ title: "Error", description: "Could not archive group.", variant: "destructive" });
      }
    });
  };

  const handleRestore = () => {
    updateGroup.mutate({ groupId: id, data: { status: "active" } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
        queryClient.invalidateQueries({ queryKey: ["/api/groups", "archived"] });
        toast({ title: "Group restored", description: "The group is now active again." });
      },
      onError: () => {
        toast({ title: "Error", description: "Could not restore group.", variant: "destructive" });
      }
    });
  };

  if (groupLoading) {
    return (
      <Layout>
        <div className="space-y-6 animate-pulse">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-32 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!group) return <Layout><div>Group not found</div></Layout>;

  const isArchived = group.status === "archived";

  return (
    <Layout>
      <div className="mb-6">
        <Link
          href={isArchived ? "/groups/archived" : "/groups"}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {isArchived ? "Back to Archived" : "Back to Groups"}
        </Link>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-serif font-bold text-foreground">{group.name}</h1>
              <Badge variant={
                isArchived ? "outline" :
                group.status === "active" ? "default" :
                group.status === "completed" ? "secondary" : "outline"
              }>
                {group.status}
              </Badge>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">Created {formatDate(group.created_at)}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {!isArchived && (
              <>
                <Button variant="outline" onClick={() => setLocation(`/groups/${id}/auctions`)} className="gap-2">
                  <Gavel className="h-4 w-4" />
                  Auctions
                </Button>
                <Button onClick={() => setLocation(`/groups/${id}/contributions`)} className="gap-2">
                  <HandCoins className="h-4 w-4" />
                  Contributions
                </Button>
              </>
            )}
            {isArchived ? (
              <Button
                variant="outline"
                className="gap-2"
                onClick={handleRestore}
                disabled={updateGroup.isPending}
              >
                <RotateCcw className="h-4 w-4" />
                Restore Group
              </Button>
            ) : (
              <Dialog open={isArchiveOpen} onOpenChange={setIsArchiveOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="gap-2 text-muted-foreground hover:text-foreground border-muted-foreground/30">
                    <Archive className="h-4 w-4" />
                    Archive
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Archive this group?</DialogTitle>
                    <DialogDescription>
                      Archiving will hide <strong>{group.name}</strong> from the main dashboard and groups list.
                      All members, contributions, and auction history will be permanently preserved and viewable
                      in the Archived Groups section. Nothing is deleted.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsArchiveOpen(false)}>Cancel</Button>
                    <Button
                      onClick={handleArchive}
                      disabled={updateGroup.isPending}
                      className="gap-2"
                    >
                      <Archive className="h-4 w-4" />
                      {updateGroup.isPending ? "Archiving..." : "Archive Group"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Group Specifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Total Pool</p>
                <p className="font-mono text-xl font-semibold">{formatCurrency(group.total_amount)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Monthly</p>
                <p className="font-mono text-xl font-semibold">{formatCurrency(group.contribution_amount)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Duration</p>
                <p className="font-mono text-xl font-semibold">{group.duration_months} mo</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Start Date</p>
                <p className="font-mono text-sm font-semibold mt-1">{formatDate(group.start_date)}</p>
              </div>
            </div>
            
            <div className="mt-8">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Progress: {group.months_completed} of {group.duration_months} months</span>
                <span className="font-mono">{Math.round((group.months_completed / group.duration_months) * 100)}%</span>
              </div>
              <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-primary h-full transition-all" 
                  style={{ width: `${(group.months_completed / group.duration_months) * 100}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {isArchived ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                This group is archived. Restore it to record new contributions or auctions.
              </p>
            ) : (
              <>
                <Button variant="outline" className="w-full justify-start" onClick={() => setLocation(`/groups/${id}/contributions`)}>
                  <HandCoins className="mr-2 h-4 w-4" /> Record Collection
                </Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => setLocation(`/groups/${id}/auctions`)}>
                  <Gavel className="mr-2 h-4 w-4" /> Run Auction
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Members</CardTitle>
            <CardDescription>{members?.length || 0} / {group.duration_months} members needed</CardDescription>
          </div>
          
          {!isArchived && (
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Add Member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Member</DialogTitle>
                  <DialogDescription>Add a member to participate in this chit fund.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input 
                      id="name" 
                      value={newMemberName} 
                      onChange={e => setNewMemberName(e.target.value)} 
                      placeholder="Enter member's full name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number (Optional)</Label>
                    <Input 
                      id="phone" 
                      value={newMemberPhone} 
                      onChange={e => setNewMemberPhone(e.target.value)} 
                      placeholder="Enter phone number"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                  <Button onClick={handleAddMember} disabled={!newMemberName.trim() || addMember.isPending}>
                    {addMember.isPending ? "Adding..." : "Add Member"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          {membersLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : !members || members.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground border border-dashed rounded-md">
              No members added yet. Add members to start collecting contributions.
            </div>
          ) : (
            <div className="border rounded-md divide-y overflow-hidden">
              <div className="grid grid-cols-12 bg-muted/50 p-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <div className="col-span-5 sm:col-span-4">Name</div>
                <div className="col-span-4 hidden sm:block">Contact</div>
                <div className="col-span-4 sm:col-span-3 text-center">Status</div>
                <div className="col-span-3 sm:col-span-1 text-right">Action</div>
              </div>
              <div className="divide-y max-h-[400px] overflow-y-auto">
                {members.map(member => (
                  <div key={member.id} className="grid grid-cols-12 items-center p-3 text-sm hover:bg-muted/30 transition-colors">
                    <div className="col-span-5 sm:col-span-4 font-medium">{member.name}</div>
                    <div className="col-span-4 hidden sm:block text-muted-foreground">{member.phone || '-'}</div>
                    <div className="col-span-4 sm:col-span-3 text-center flex items-center justify-center gap-1.5 flex-wrap">
                      {member.has_won && (
                        <Badge variant="secondary" className="gap-1 bg-amber-100 text-amber-800 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300">
                          <Trophy className="h-3 w-3" /> Winner
                        </Badge>
                      )}
                      {(() => {
                        const status = paymentStatusByMember[member.id];
                        if (status === "paid") {
                          return <Badge className="bg-primary/10 text-primary hover:bg-primary/10 pointer-events-none">Paid</Badge>;
                        }
                        if (status === "overdue") {
                          return <Badge variant="destructive">Overdue</Badge>;
                        }
                        return <Badge variant="outline" className="text-muted-foreground">Pending</Badge>;
                      })()}
                    </div>
                    <div className="col-span-3 sm:col-span-1 flex justify-end">
                      {!isArchived && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleRemoveMember(member.id)}
                          disabled={member.has_won}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </Layout>
  );
}
