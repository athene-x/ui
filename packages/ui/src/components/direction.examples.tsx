import { Direction } from "@athene-x/ui/components/direction"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@athene-x/ui/components/tabs"

// Upstream ships no direction example. `Direction` sets the reading direction
// of a section, for its layout and for the keyboard of the Base UI parts in
// it: here right to left, so the first tab sits on the right.
export function RightToLeft() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <p className="text-sm text-muted-foreground">Right to left</p>
      <Direction direction="rtl" lang="ar">
        <Tabs defaultValue="profile">
          <TabsList aria-label="الحساب">
            <TabsTrigger value="profile">الملف الشخصي</TabsTrigger>
            <TabsTrigger value="privacy">الخصوصية</TabsTrigger>
          </TabsList>
          <TabsContent value="profile">إعدادات الملف الشخصي</TabsContent>
          <TabsContent value="privacy">إعدادات الخصوصية</TabsContent>
        </Tabs>
      </Direction>
    </div>
  )
}
