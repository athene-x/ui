export type CustomerStatus = "active" | "suspended"

export type Customer = {
  id: string
  name: string
  email: string
  company: string
  status: CustomerStatus
}

// Fictional people and companies for the demo.
export const customers: Customer[] = [
  {
    id: "c1",
    name: "Ava Thompson",
    email: "ava@northpeak.example",
    company: "Northpeak",
    status: "active",
  },
  {
    id: "c2",
    name: "Liam Carter",
    email: "liam@bluefern.example",
    company: "Bluefern",
    status: "active",
  },
  {
    id: "c3",
    name: "Mia Rodriguez",
    email: "mia@lumenworks.example",
    company: "Lumenworks",
    status: "suspended",
  },
  {
    id: "c4",
    name: "Noah Kim",
    email: "noah@harborline.example",
    company: "Harborline",
    status: "active",
  },
  {
    id: "c5",
    name: "Sofia Rossi",
    email: "sofia@quillstone.example",
    company: "Quillstone",
    status: "active",
  },
  {
    id: "c6",
    name: "Ethan Walker",
    email: "ethan@cedarbyte.example",
    company: "Cedarbyte",
    status: "suspended",
  },
  {
    id: "c7",
    name: "Isabella Chen",
    email: "isabella@orchidlabs.example",
    company: "Orchid Labs",
    status: "active",
  },
  {
    id: "c8",
    name: "Lucas Moreau",
    email: "lucas@ironleaf.example",
    company: "Ironleaf",
    status: "active",
  },
  {
    id: "c9",
    name: "Chloe Nguyen",
    email: "chloe@sunmill.example",
    company: "Sunmill",
    status: "active",
  },
  {
    id: "c10",
    name: "James Okafor",
    email: "james@tidewater.example",
    company: "Tidewater",
    status: "suspended",
  },
  {
    id: "c11",
    name: "Emma Larsen",
    email: "emma@fjordline.example",
    company: "Fjordline",
    status: "active",
  },
  {
    id: "c12",
    name: "Oliver Brandt",
    email: "oliver@kestrel.example",
    company: "Kestrel",
    status: "active",
  },
]

export const statusLabels: Record<CustomerStatus, string> = {
  active: "Active",
  suspended: "Suspended",
}
