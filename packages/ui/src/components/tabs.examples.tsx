import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@athene-x/ui/components/tabs"

// `size="lg"` on `TabsList`: the list and its tabs one step taller than the
// style's, beside the default.
export function Sizes() {
  return (
    <div className="grid w-80 gap-6">
      <div className="grid gap-2">
        <p className="text-sm text-muted-foreground">Default</p>
        <Tabs defaultValue="overview">
          <TabsList aria-label="Account, default">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">Plan, usage and members.</TabsContent>
          <TabsContent value="billing">Invoices and payment.</TabsContent>
        </Tabs>
      </div>
      <div className="grid gap-2">
        <p className="text-sm text-muted-foreground">Large</p>
        <Tabs defaultValue="overview">
          <TabsList size="lg" aria-label="Account, large">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">Plan, usage and members.</TabsContent>
          <TabsContent value="billing">Invoices and payment.</TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
