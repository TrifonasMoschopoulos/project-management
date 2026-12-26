import {
  Member,
  CreateMemberInput,
  EditMemberInput,
  DeleteMemberInput,
  MEMBER_FULL_NAME_MIN_LENGTH,
  MEMBER_FULL_NAME_MAX_LENGTH
} from '../../shared/memberTypes'

import {
  getMembers as getMembersFromRepository,
  getMemberById,
  getMemberByFullName,
  insertMember,
  updateMember,
  deleteMember as deleteMemberFromRepository
} from '../repositories/memberRepository'

import { getCurrentUser } from '../auth/session'

function normalizeFullName(full_name: string): string {
  //Removes front and back whitespaces, seperates all words seperated by whitespaces
  //and connects them again with one whitespace between them.
  return full_name.trim().split(/\s+/).join(' ')
}

export function createMember(member: CreateMemberInput): Member {
  //Access: Only logged-in admin
  if (!getCurrentUser()) throw new Error('NotLoggedInError')
  if (getCurrentUser()?.role !== 'admin') throw new Error('NoPermissionError')

  //No full_name is provided, or full_name has only whitespace characters
  if (member.full_name == null || !member.full_name.trim()) throw new Error('EmptyFieldError')

  //Name length must be between 4 and 30
  const fullName = normalizeFullName(member.full_name)
  if (
    fullName.length < MEMBER_FULL_NAME_MIN_LENGTH ||
    fullName.length > MEMBER_FULL_NAME_MAX_LENGTH
  )
    throw new Error('InvalidValueError')

  //Name must be unique
  const storedMember = getMemberByFullName(fullName)
  if (storedMember) throw new Error('AlreadyExistsError')

  const id = insertMember(fullName)
  return {
    id: id,
    full_name: fullName
  }
}

export function editMember(member: EditMemberInput): Member {
  //Access: Only logged-in admin
  if (!getCurrentUser()) throw new Error('NotLoggedInError')
  if (getCurrentUser()?.role !== 'admin') throw new Error('NoPermissionError')

  //No full_name is provided, or full_name has only whitespace characters
  if (member.full_name == null || !member.full_name.trim()) throw new Error('EmptyFieldError')

  //Name length must be between 4 and 30
  const fullName = normalizeFullName(member.full_name)
  if (
    fullName.length < MEMBER_FULL_NAME_MIN_LENGTH ||
    fullName.length > MEMBER_FULL_NAME_MAX_LENGTH
  )
    throw new Error('InvalidValueError')

  //Check if member id exists, if not throw Error
  const oldMemberVersion: Member | null = getMemberById(member.id)
  if (oldMemberVersion == null) throw new Error('NotFoundError')

  //Name must be unique
  const storedMember = getMemberByFullName(fullName)
  //If the NEW NAME is the same with another name, then check ID's, This will work well in the future with extra fields
  if (storedMember != null && storedMember.id !== member.id) throw new Error('AlreadyExistsError')

  const updatedMember: Member = {
    id: member.id,
    full_name: fullName //The normalized fullName!!
  }
  updateMember(updatedMember)
  return updatedMember
}

export function deleteMember(member: DeleteMemberInput): void {
  //Access: Only logged-in admin
  if (!getCurrentUser()) throw new Error('NotLoggedInError')
  if (getCurrentUser()?.role !== 'admin') throw new Error('NoPermissionError')

  //check member with that id exists
  const memberToDelete: Member | null = getMemberById(member.id)
  if (memberToDelete == null) throw new Error('NotFoundError')

  deleteMemberFromRepository(member.id)
}

export function getMembers(): Member[] {
  //Access: A logged-in user with role 'admin' or 'supervisor'
  if (!getCurrentUser()) throw new Error('NotLoggedInError')
  return getMembersFromRepository()
}
