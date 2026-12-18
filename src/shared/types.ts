export type UserRole = 'admin' | 'supervisor'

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

// Functions that can be called by renderer (window.api)
export interface Api {
  adminExists: () => Promise<boolean>
  createUser: (user: CreateUserInput) => Promise<User>
  login: (credentials: LoginInput) => Promise<User>
  logout: () => Promise<void>
}
