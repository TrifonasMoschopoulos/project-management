import { ipcMain } from 'electron'
import type {
  CreateProjectInput,
  EditProjectInput,
  ChangeProjectStatusInput
} from '../../shared/types'
import { createProject, editProject, setStatus, getProjects } from '../services/projectService'

export function registerProjectHandlers(): void {
  ipcMain.handle('projects:create', (_event, input: CreateProjectInput) => createProject(input))
  ipcMain.handle('projects:edit', (_event, input: EditProjectInput) => editProject(input))
  ipcMain.handle('projects:setStatus', (_event, input: ChangeProjectStatusInput) =>
    setStatus(input)
  )
  ipcMain.handle('projects:getAll', () => getProjects())
}
