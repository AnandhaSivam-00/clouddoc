export const category={
    // Internal people
    EMPLOYEE: "EMPLOYEE",
    INTERN: "INTERN",
    EXEC_DIRECTOR: "EXEC_DIRECTOR",
    DEPT_HEAD: "DEPT_HEAD",
    GRC_TEAM: "GRC_TEAM",

    // External people
    GOVT_BODIES: "GOVT_BODIES",
    BOARD_OF_DIRECTOR: "BOARD_OF_DIRECTOR",
    ADVISOR: "ADVISOR",
    INVESTORS: "INVESTORS"

} as const;

export type CategoryTypes = typeof category[keyof typeof category];

export const CATEGORY_VALUES = Object.values(category) as CategoryTypes[]

export const INTERNAL_CATEGORIES: CategoryTypes[] = [
  category.EMPLOYEE,
  category.INTERN,
  category.EXEC_DIRECTOR,
  category.DEPT_HEAD,
  category.GRC_TEAM,
];

export const EXTERNAL_CATEGORIES: CategoryTypes[] = [
  category.GOVT_BODIES,
  category.BOARD_OF_DIRECTOR,
  category.ADVISOR,
  category.INVESTORS,
];

export const ADMIN_EXCLUDED_CATEGORIES: CategoryTypes[] = [
  category.EMPLOYEE,
  category.ADVISOR,
  category.INTERN,
  category.GOVT_BODIES,
  category.INVESTORS,
];
