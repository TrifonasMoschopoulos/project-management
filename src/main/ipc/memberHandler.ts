import { ipcMain } from 'electron'
import type {
  CreateMemberInput,
  EditMemberInput,
  DeleteMemberInput
} from '../../shared/memberTypes'
import { createMember, editMember, deleteMember, getMembers } from '../services/memberService'

export function registerMemberHandlers(): void {
  ipcMain.handle('members:create', (_event, input: CreateMemberInput) => createMember(input))
  ipcMain.handle('members:edit', (_event, input: EditMemberInput) => editMember(input))
  ipcMain.handle('members:delete', (_event, input: DeleteMemberInput) => deleteMember(input))
  ipcMain.handle('members:getAll', () => getMembers())
}
