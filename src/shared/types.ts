export type UserRole = 'admin' | 'supervisor'

export const PROJECT_STATUS_VALUES = ['active', 'paused', 'completed', 'cancelled'] as const
export type ProjectStatus = (typeof PROJECT_STATUS_VALUES)[number]

export const MEMBER_FULL_NAME_MIN_LENGTH = 4
export const MEMBER_FULL_NAME_MAX_LENGTH = 30

// Create User
export interface CreateUserInput {
  username: string
  password: string
  role: UserRole
}

// Login
export interface LoginInput {
  username: string
  password: string
}

// User information visible to the frontend
export interface User {
  id: number
  username: string
  role: UserRole
}

export interface CreateProjectInput {
  title: string
  description: string | null
}

export interface EditProjectInput {
  id: number
  title: string
  description: string | null
}

export interface ChangeProjectStatusInput {
  id: number
  status: ProjectStatus
}

export interface Project {
  id: number
  title: string
  description: string | null
  status: ProjectStatus
}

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

// Functions that can be called by renderer (window.api)
export interface Api {
  // users
  adminExists: () => Promise<boolean>
  createUser: (user: CreateUserInput) => Promise<User>
  login: (credentials: LoginInput) => Promise<User>
  logout: () => Promise<void>

  // projects
  createProject: (project: CreateProjectInput) => Promise<Project>
  editProject: (project: EditProjectInput) => Promise<Project>
  setStatus: (project: ChangeProjectStatusInput) => Promise<Project>
  getProjects: () => Promise<Project[]>

  // members
  createMember: (member: CreateMemberInput) => Promise<Member>
  editMember: (member: EditMemberInput) => Promise<Member>
  deleteMember: (member: DeleteMemberInput) => Promise<void>
  getMembers: () => Promise<Member[]>
}
