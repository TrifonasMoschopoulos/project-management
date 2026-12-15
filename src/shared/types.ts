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



