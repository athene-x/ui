import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@athene-x/ui/components/navigation-menu"

// Upstream ships no navigation menu example, so this is the menu's one page
// in the demo and the smoke run. `positioner` passes props to the popup's
// positioner: `popupLabel` names the popup for screen readers. Closed: Base
// UI's focus guards around an open popup fail axe.
export function Default() {
  return (
    <div className="grid justify-items-start gap-2">
      <p className="text-sm text-muted-foreground">Site navigation</p>
      <NavigationMenu
        aria-label="Workspace"
        positioner={{ popupLabel: "Customer pages" }}
      >
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Customers</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#customers">
                Customer list
              </NavigationMenuLink>
              <NavigationMenuLink href="#new-customer">
                Add customer
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink
              href="#reports"
              className={navigationMenuTriggerStyle()}
            >
              Reports
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  )
}
