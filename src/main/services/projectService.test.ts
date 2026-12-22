import { beforeEach, describe, expect, test } from 'vitest'
import { closeDb } from '../db/database'
import { clearCurrentUser, setCurrentUser } from '../auth/session'
import { createProject, editProject, setStatus, getProjects } from './projectService'
import { insertProject, getProjectById } from '../repositories/projectRepository'
import type { ProjectStatus, UserRole } from '../../shared/types'

// -- Helpers --

function loginAs(role: UserRole): void {
  setCurrentUser(1, role === 'admin' ? 'nikos' : 'maria', role)
}

function saveProjectToDb(
  title: string,
  description: string | null,
  status: ProjectStatus = 'active'
): number {
  return insertProject(title, description, status)
}

const EMPTY_VALUES = ['', '   ', null]

// Before each test: new empty database, nobody is logged-in
beforeEach(() => {
  closeDb()
  clearCurrentUser()
})

// -- Access rules --

describe('access', () => {
  const adminOnlyCalls = [
    { name: 'createProject', call: () => createProject({ title: 'Beta', description: null }) },
    { name: 'editProject', call: () => editProject({ id: 1, title: 'Beta', description: null }) },
    { name: 'setStatus', call: () => setStatus({ id: 1, status: 'paused' }) }
  ]
  const allCalls = [...adminOnlyCalls, { name: 'getProjects', call: () => getProjects() }]

  for (const { name, call } of allCalls) {
    test(`${name} throws NotLoggedInError when nobody is logged in`, () => {
      expect(call).toThrow('NotLoggedInError')
    })
  }

  for (const { name, call } of adminOnlyCalls) {
    test(`${name} throws NoPermissionError for a supervisor`, () => {
      loginAs('supervisor')
      expect(call).toThrow('NoPermissionError')
    })
  }
})

// -- Create project --

describe('createProject', () => {
  beforeEach(() => {
    loginAs('admin')
  })

  // -- Successful create scenarios

  test('creates an active project and saves it to the database', () => {
    const project = createProject({ title: 'Alpha', description: 'First project' })

    expect(project).toEqual({
      id: expect.any(Number),
      title: 'Alpha',
      description: 'First project',
      status: 'active'
    })
    expect(getProjectById(project.id)).toEqual(project)
  })

  for (const description of EMPTY_VALUES) {
    test(`saves description ${JSON.stringify(description)} as null at DB and service returns null`, () => {
      const project = createProject({ title: 'Alpha', description })

      expect(getProjectById(project.id)?.description).toBeNull()
      expect(project.description).toBeNull()
    })
  }

  // -- Failure create scenarios

  for (const title of EMPTY_VALUES) {
    test(`throws EmptyFieldError for title ${JSON.stringify(title)}`, () => {
      expect(() =>
        createProject({ title: title as string, description: 'Chatbot Project' })
      ).toThrow('EmptyFieldError')
    })
  }

  test('throws AlreadyExistsError when the title already exists', () => {
    saveProjectToDb('Alpha', null)

    expect(() => createProject({ title: 'Alpha', description: 'Other' })).toThrow(
      'AlreadyExistsError'
    )
  })
})

// -- Edit project --

describe('editProject', () => {
  let existingId: number

  beforeEach(() => {
    loginAs('admin')
    existingId = saveProjectToDb('Alpha', 'First project', 'paused')
  })

  // Successful edit scenarios
  test('updates title and description, and keeps the status', () => {
    const project = editProject({ id: existingId, title: 'Alpha v2', description: 'Updated' })

    expect(project).toEqual({
      id: existingId,
      title: 'Alpha v2',
      description: 'Updated',
      status: 'paused'
    })
    expect(getProjectById(existingId)).toEqual(project)
  })

  test('accepts the project own title', () => {
    const project = editProject({ id: existingId, title: 'Alpha', description: 'Updated' })

    expect(project.description).toBe('Updated')
  })

  for (const description of EMPTY_VALUES) {
    test(`saves description ${JSON.stringify(description)} as null`, () => {
      editProject({ id: existingId, title: 'Alpha', description })

      expect(getProjectById(existingId)?.description).toBeNull()
    })
  }

  // Failure edit scenarios
  test('throws NotFoundError when the id does not exist', () => {
    expect(() => editProject({ id: 999, title: 'Beta', description: null })).toThrow(
      'NotFoundError'
    )
  })

  test('throws AlreadyExistsError when the title belongs to another project', () => {
    saveProjectToDb('Beta', null)

    expect(() => editProject({ id: existingId, title: 'Beta', description: null })).toThrow(
      'AlreadyExistsError'
    )
  })

  for (const title of EMPTY_VALUES) {
    test(`throws EmptyFieldError for title ${JSON.stringify(title)}`, () => {
      expect(() =>
        editProject({ id: existingId, title: title as string, description: 'A description text' })
      ).toThrow('EmptyFieldError')
    })
  }
})

// -- Change project status --

describe('setStatus', () => {
  let existingId: number

  beforeEach(() => {
    loginAs('admin')
    existingId = saveProjectToDb('Alpha', 'First project', 'active')
  })

  // Successful status change scenarios
  test('updates only the status', () => {
    const project = setStatus({ id: existingId, status: 'completed' })

    expect(project).toEqual({
      id: existingId,
      title: 'Alpha',
      description: 'First project',
      status: 'completed'
    })
    expect(getProjectById(existingId)).toEqual(project)
  })

  // Failure status change scenarios
  test('throws NotFoundError when the id does not exist', () => {
    expect(() => setStatus({ id: 999, status: 'completed' })).toThrow('NotFoundError')
  })

  for (const status of ['unknown', 'Active']) {
    test(`throws InvalidValueError for status '${status}'`, () => {
      expect(() => setStatus({ id: existingId, status: status as ProjectStatus })).toThrow(
        'InvalidValueError'
      )
    })
  }
})

// -- Retrieve all projects --

describe('getProjects', () => {
  test('returns all the projects', () => {
    loginAs('admin')
    const alphaId = saveProjectToDb('Alpha', 'First project')
    const betaId = saveProjectToDb('Beta', null, 'paused')

    const projects = getProjects()

    expect(projects).toHaveLength(2)
    expect(projects).toEqual(
      expect.arrayContaining([
        { id: alphaId, title: 'Alpha', description: 'First project', status: 'active' },
        { id: betaId, title: 'Beta', description: null, status: 'paused' }
      ])
    )
  })

  test('returns an empty array when there are no projects', () => {
    loginAs('admin')

    expect(getProjects()).toEqual([])
  })

  test('works for a supervisor', () => {
    loginAs('supervisor')
    const alphaId = saveProjectToDb('Alpha', null)
    const betaId = saveProjectToDb('Beta', 'Beta description', 'cancelled')
    const gammaId = saveProjectToDb('Gamma', 'gamma description', 'completed')

    const projects = getProjects()

    expect(projects).toHaveLength(3)

    expect(projects).toEqual(
      expect.arrayContaining([
        { id: alphaId, title: 'Alpha', description: null, status: 'active' },
        { id: betaId, title: 'Beta', description: 'Beta description', status: 'cancelled' },
        { id: gammaId, title: 'Gamma', description: 'gamma description', status: 'completed' }
      ])
    )
  })
})
