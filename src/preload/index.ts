import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Api } from '../shared/types'
import { unwrapMessage } from './errorHandler'

async function invoke(channel: string, ...args: any[]): Promise<any> {
  try {
    return await ipcRenderer.invoke(channel, ...args)
  } catch (error) {
    if (error instanceof Error) {
      const message = unwrapMessage(channel, error.message)
      throw new Error(message)
    }
    throw error
  }
}

// Custom APIs for renderer
const api: Api = {
  // user functions
  adminExists: () => invoke('users:adminExists'),
  createUser: (user) => invoke('users:createUser', user),
  login: (credentials) => invoke('users:login', credentials),
  logout: () => invoke('users:logout'),

  // project functions
  createProject: (project) => invoke('projects:create', project),
  editProject: (project) => invoke('projects:edit', project),
  setStatus: (projectStatus) => invoke('projects:setStatus', projectStatus),
  getProjects: () => invoke('projects:getAll'),

  // member functions
  createMember: (member) => invoke('members:create', member),
  editMember: (member) => invoke('members:edit', member),
  deleteMember: (member) => invoke('members:delete', member),
  getMembers: () => invoke('projects:getAll')
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
