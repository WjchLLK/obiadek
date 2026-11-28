export const options = {
  cuisine: { polish: "Polska", italian: "Włoska", asian: "Azjatycka", other: "Inna" },
  meat: { none: "Bez mięsa", chicken: "Kurczak", pork: "Wieprzowina", beef: "Wołowina", fish: "Ryba", other: "Inne" },
  carbohydrate: {
    none: "Bez dodatku węglowodanowego",
    potatoes: "Ziemniaki",
    rice: "Ryż",
    pasta: "Makaron",
    groats: "Kasza",
    bread: "Pieczywo",
    other: "Inne",
  },
  dishType: { soup: "Zupa", main: "Danie główne", salad: "Sałatka", other: "Inne" },
  temperature: { hot: "Na ciepło", cold: "Na zimno" },
  preparation: { cooked: "Gotowane", baked: "Pieczone", fried: "Smażone", raw: "Surowe", other: "Inne" },
} as const;

const single = ["cuisine", "meat", "carbohydrate", "dishType"] as const;
const multiple = ["temperature", "preparation"] as const;
type Category = keyof typeof options;
export type Criteria = { people: number } & Record<(typeof single)[number], string | null> &
  Record<(typeof multiple)[number], string[]>;
export interface Candidate {
  name: string;
  costGrosz: number;
  minutes: number;
  tags: Record<Category, string[]>;
}
export interface Proposal {
  name: string;
  costZl: number;
  minutes: number;
}

function validOption(category: Category, value: string): boolean {
  return Object.hasOwn(options[category], value);
}

export function parseCriteria(form: FormData): Criteria {
  const allowed = new Set(["people", ...single, ...multiple]);
  for (const key of form.keys()) if (!allowed.has(key)) throw new Error("Invalid criteria");
  const people = form.getAll("people");
  if (people.length !== 1 || typeof people[0] !== "string" || !/^(?:[1-9]|1\d|20)$/.test(people[0]))
    throw new Error("Invalid criteria");
  const result = { people: Number(people[0]) } as Criteria;
  for (const category of single) {
    const values = form.getAll(category);
    if (values.length > 1 || values.some((v) => typeof v !== "string" || (v !== "" && !validOption(category, v))))
      throw new Error("Invalid criteria");
    const selected = values[0] as string | undefined;
    result[category] = selected === "" ? null : (selected ?? null);
  }
  for (const category of multiple) {
    const values = form.getAll(category);
    if (
      values.some((v) => typeof v !== "string" || !validOption(category, v)) ||
      new Set(values).size !== values.length
    )
      throw new Error("Invalid criteria");
    result[category] = values as string[];
  }
  return result;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateCandidates(value: unknown, criteria: Criteria): Candidate[] {
  if (
    !isObject(value) ||
    Object.keys(value).length !== 1 ||
    !Array.isArray(value.candidates) ||
    value.candidates.length > 10
  )
    throw new Error("Invalid response");
  const candidates: Candidate[] = [];
  const names = new Set<string>();
  for (const item of value.candidates as unknown[]) {
    if (
      !isObject(item) ||
      Object.keys(item).length !== 4 ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 120 ||
      !Number.isSafeInteger(item.costGrosz) ||
      (item.costGrosz as number) <= 0 ||
      (item.costGrosz as number) > 10000000 ||
      !Number.isSafeInteger(item.minutes) ||
      (item.minutes as number) <= 0 ||
      (item.minutes as number) > 10000 ||
      !isObject(item.tags) ||
      Object.keys(item.tags).length !== 6
    )
      throw new Error("Invalid response");
    const tags = item.tags;
    for (const category of [...single, ...multiple]) {
      const values: unknown = tags[category];
      if (
        !Array.isArray(values) ||
        values.length < 1 ||
        values.length > Object.keys(options[category]).length ||
        values.some((v: unknown) => typeof v !== "string" || !validOption(category, v)) ||
        new Set(values).size !== values.length
      )
        throw new Error("Invalid response");
      if ((category === "meat" || category === "carbohydrate") && values.includes("none") && values.length > 1)
        throw new Error("Invalid response");
    }
    const candidate = item as unknown as Candidate;
    const matches =
      single.every((category) => !criteria[category] || candidate.tags[category].includes(criteria[category])) &&
      multiple.every(
        (category) =>
          criteria[category].length === 0 || criteria[category].some((v) => candidate.tags[category].includes(v)),
      );
    const name = candidate.name.trim();
    const key = name.toLocaleLowerCase("pl-PL");
    if (matches && !names.has(key)) {
      names.add(key);
      candidates.push({ ...candidate, name });
    }
  }
  if (value.candidates.length > 0 && candidates.length === 0) throw new Error("No matching candidates");
  return candidates;
}

export function selectProposals(candidates: Candidate[], random: () => number = Math.random): Proposal[] {
  const pool = candidates.slice();
  const result: Proposal[] = [];
  while (pool.length && result.length < 3) {
    const index = Math.floor(random() * pool.length);
    const [candidate] = pool.splice(index, 1);
    result.push({ name: candidate.name, costZl: Math.ceil(candidate.costGrosz / 500) * 5, minutes: candidate.minutes });
  }
  return result;
}
