import { ipcMain } from 'electron'
import { adminExists, createUser, login, logout } from '../services/userService'
import type { CreateUserInput, LoginInput } from '../../shared/types'

export function registerUserHandlers(): void {
  ipcMain.handle('users:adminExists', () => adminExists())
  ipcMain.handle('users:createUser', (_event, input: CreateUserInput) => createUser(input))
  ipcMain.handle('users:login', (_event, input: LoginInput) => login(input))
  ipcMain.handle('users:logout', () => logout())
}
