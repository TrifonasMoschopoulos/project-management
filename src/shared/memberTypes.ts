export const MEMBER_FULL_NAME_MIN_LENGTH = 4
export const MEMBER_FULL_NAME_MAX_LENGTH = 30

export interface CreateMemberInput {
  full_name: string
}

export interface EditMemberInput {
  id: number
  full_name: string
}

export interface DeleteMemberInput {
  id: number
}

export interface Member {
  id: number
  full_name: string
}
