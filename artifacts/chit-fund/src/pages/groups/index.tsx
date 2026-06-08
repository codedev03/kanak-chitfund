import React from "react";
import { useListGroups } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Users, Calendar, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Groups() {
  const { data: groups, isLoading, error } = useListGroups();

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Chit Groups</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage all rotating savings groups.</p>
        </div>
        <Link href="/groups/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Create Group
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-20 bg-muted/50"></CardHeader>
              <CardContent className="py-4 space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
              <CardFooter className="h-14 bg-muted/20"></CardFooter>
            </Card>
          ))}
        </div>
      ) : error ? (
        <div className="bg-destructive/10 text-destructive p-4 rounded-md">
          Error loading groups.
        </div>
      ) : !groups || groups.length === 0 ? (
        <div className="text-center py-16 px-4 border border-dashed rounded-lg bg-card">
          <BookOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-serif font-medium">No groups yet</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-6">Create your first chit fund group to get started.</p>
          <Link href="/groups/new">
            <Button>Create Group</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {groups.map((group) => (
            <Card key={group.id} className="flex flex-col hover:shadow-md transition-shadow">
              <CardHeader className="pb-3 border-b border-border/50">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg font-serif">{group.name}</CardTitle>
                  <Badge variant={group.status === 'active' ? 'default' : group.status === 'completed' ? 'secondary' : 'outline'}>
                    {group.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="py-4 flex-1 space-y-4">
                <div className="grid grid-cols-2 gap-y-4 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs uppercase tracking-wider block mb-1">Total Pool</span>
                    <span className="font-mono font-medium">{formatCurrency(group.total_amount)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs uppercase tracking-wider block mb-1">Per Member</span>
                    <span className="font-mono font-medium">{formatCurrency(group.contribution_amount)}/mo</span>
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
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-mono font-medium">{group.months_completed}/{group.duration_months} mo</span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-primary h-full transition-all" 
                      style={{ width: `${(group.months_completed / group.duration_months) * 100}%` }}
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-3 pb-3 border-t border-border/50 bg-muted/20">
                <Link href={`/groups/${group.id}`} className="w-full">
                  <Button variant="ghost" className="w-full justify-between hover:bg-background">
                    View Ledger
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </Layout>
  );
}
import { BookOpen } from "lucide-react";