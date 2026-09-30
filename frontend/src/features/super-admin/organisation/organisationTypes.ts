export interface Organisation {
    _id: string,
    name: string,
    theme: string,
    logoGridFsId: string,
    createdAt:Date
}

export type OrganisationState = {
    organisations: Organisation[],
    loading: boolean,
    error: string | null
}

export type CreateOrgPayload = {
    name: string,
    themeColor: {
        primaryColor: string,
        secondaryColor: string
    },
    logo?: File | null
}