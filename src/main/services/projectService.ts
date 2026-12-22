import {
  Project,
  CreateProjectInput,
  EditProjectInput,
  ChangeProjectStatusInput,
  PROJECT_STATUS_VALUES
} from '../../shared/types'

import {
  getProjects as getProjectsFromRepository,
  getProjectById,
  getProjectByTitle,
  insertProject,
  updateProject
} from '../repositories/projectRepository'
import { getCurrentUser } from '../auth/session'

const DEFAULT_STATUS_ON_CREATE = 'active'

function convertToNullIfEmpty(value: string | null): string | null {
  if (value != null && !value.trim()) return null

  return value
}

// Note: If the description given consists of only whitespace characters, it is converted to null.
export function createProject(project: CreateProjectInput): Project {
  //Access: Only logged-in admin
  if (!getCurrentUser()) throw new Error('NotLoggedInError')
  if (getCurrentUser()?.role !== 'admin') throw new Error('NoPermissionError')

  if (project.title == null || !project.title.trim()) throw new Error('EmptyFieldError')

  const storedProject = getProjectByTitle(project.title)
  if (storedProject) throw new Error('AlreadyExistsError')

  const convertedDescription = convertToNullIfEmpty(project.description)
  const id = insertProject(project.title, convertedDescription, DEFAULT_STATUS_ON_CREATE)

  return {
    id: id,
    title: project.title,
    description: convertedDescription,
    status: DEFAULT_STATUS_ON_CREATE
  }
}

// Note: If the description given consists of only whitespace characters, it is converted to null.
export function editProject(project: EditProjectInput): Project {
  //Access: Only logged-in admin
  if (!getCurrentUser()) throw new Error('NotLoggedInError')
  if (getCurrentUser()?.role !== 'admin') throw new Error('NoPermissionError')

  if (project.title == null || !project.title.trim()) throw new Error('EmptyFieldError')

  const oldVersionProject: Project | null = getProjectById(project.id)
  if (oldVersionProject == null) throw new Error('NotFoundError')

  const sameTitleProject = getProjectByTitle(project.title)
  if (sameTitleProject != null && sameTitleProject.id != project.id)
    throw new Error('AlreadyExistsError')

  const convertedDescription = convertToNullIfEmpty(project.description)
  const updatedProject: Project = {
    id: project.id,
    title: project.title,
    description: convertedDescription,
    status: oldVersionProject.status
  }
  updateProject(updatedProject)

  return updatedProject
}

export function setStatus(projectStatus: ChangeProjectStatusInput): Project {
  //Access: Only logged-in admin
  if (!getCurrentUser()) throw new Error('NotLoggedInError')
  if (getCurrentUser()?.role !== 'admin') throw new Error('NoPermissionError')

  const storedProject = getProjectById(projectStatus.id)
  if (storedProject == null) throw new Error('NotFoundError')

  if (!PROJECT_STATUS_VALUES.includes(projectStatus.status)) throw new Error('InvalidValueError')

  const updatedProject: Project = {
    id: storedProject.id,
    title: storedProject.title,
    description: storedProject.description,
    status: projectStatus.status
  }
  updateProject(updatedProject)
  return updatedProject
}

export function getProjects(): Project[] {
  // Access: A logged-in user with role 'admin' or 'supervisor'
  if (!getCurrentUser()) throw new Error('NotLoggedInError')

  return getProjectsFromRepository()
}
