import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Api } from '../shared/types'

// Custom APIs for renderer
const api: Api = {
  adminExists: () => ipcRenderer.invoke('users:adminExists'),
  createUser: (user) => ipcRenderer.invoke('users:createUser', user),
  login: (credentials) => ipcRenderer.invoke('users:login', credentials),
  logout: () => ipcRenderer.invoke('users:logout')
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
