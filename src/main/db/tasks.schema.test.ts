import { beforeEach, describe, test, expect } from 'vitest'
import { getDb, closeDb } from './database'
import { Task_Status_Values } from '../../shared/taskTypes'
import {
  OLD_TIMESTAMP,
  setLastUpdatedAt,
  SuccessfulChange,
  UnsuccessfulChange
} from './schemaTestHelpers'
import { testChangesMustTrigger, testFailChangesNotTrigger } from './schemaTestHelpers'

// ----------------------  HELPERS  -----------------------

function insertTask(
  projectId: number,
  title: string | null,
  description: string | null,
  status: string | null
): number {
  const id = getDb()
    .prepare('INSERT INTO tasks (projectId, title, description, status) VALUES (?, ?, ?, ?)')
    .run(projectId, title, description, status).lastInsertRowid
  return Number(id)
}

function getTask(title: string): unknown {
  return getDb().prepare('SELECT title, description, status FROM tasks WHERE title = ?').get(title)
}

function insertProject(title: string, description: string | null, status: string | null): number {
  const id = getDb()
    .prepare('INSERT INTO projects (title, description, status) VALUES (?, ?, ?)')
    .run(title, description, status).lastInsertRowid
  return Number(id)
}

function deleteProject(title: string): void {
  getDb().prepare('DELETE FROM projects WHERE title = ?').run(title)
}

function updateTitleProject(oldTitle: string, newTitle: string): void {
  getDb().prepare('UPDATE projects SET title = ? WHERE title = ?').run(newTitle, oldTitle)
}

// ----------------------  TESTS ON TABLE  -----------------------

describe('tasks table', () => {
  const storedProject = {
    title: 'Chatbot',
    description: 'An llm that awnsers everything!',
    status: 'active'
  }
  let storedProjectId: number

  beforeEach(() => {
    closeDb()
    storedProjectId = insertProject(
      storedProject.title,
      storedProject.description,
      storedProject.status
    )
  })

  test('insert a task with title, description and correct status', () => {
    const taskTitle = 'My task'
    const taskDescription = 'A new description'
    const taskStatus = Task_Status_Values[0]

    insertTask(storedProjectId, taskTitle, taskDescription, taskStatus)

    expect(getTask(taskTitle)).toEqual({
      title: taskTitle,
      description: 'A new description',
      status: taskStatus
    })
  })

  test('insert a task without description', () => {
    const taskTitle = 'My task'
    const taskStatus = Task_Status_Values[1]

    insertTask(storedProjectId, taskTitle, null, taskStatus)

    expect(getTask(taskTitle)).toEqual({
      title: taskTitle,
      description: null,
      status: taskStatus
    })
  })

  test('Fail to insert when title is null', () => {
    const taskStatus = Task_Status_Values[2]
    const taskDescription = ' A description'

    expect(() => insertTask(storedProjectId, null, taskDescription, taskStatus)).toThrow()
  })

  const invalidStatusValues = ['active', 'inProgress', null, '']
  const taskTitle = 'My task'
  const taskDescription = 'A description'
  for (const status of invalidStatusValues) {
    test(`Fail to insert when invalid status ('${status}')is given`, () => {
      expect(() => insertTask(storedProjectId, taskTitle, taskDescription, status)).toThrow()
    })
  }

  test('Fail to insert when title is used by other task', () => {
    const storedTask = {
      title: 'Stored task',
      description: 'An old task',
      status: Task_Status_Values[2]
    }
    insertTask(storedProjectId, storedTask.title, storedTask.description, storedTask.status)

    const newTask = {
      title: 'Stored task',
      description: 'A new task',
      status: Task_Status_Values[0]
    }

    expect(() =>
      insertTask(storedProjectId, newTask.title, newTask.description, newTask.status)
    ).toThrow()
  })

  test('Fail to insert when the projectId does not belong to any existing project', () => {
    const task = { title: 'TaskA', description: 'A description', status: Task_Status_Values[3] }

    expect(() => insertTask(999, task.title, task.description, task.status)).toThrow()
  })
})

// ----------------------  CASCADE TESTS  -----------------------

describe('cascade delete: projects -> tasks', () => {
  const mainProject = {
    title: 'The main project',
    description: 'This project will be processed (deleted or updated)',
    status: 'active'
  }

  const constantProject = {
    title: 'The constant project',
    description: 'This project will not change',
    status: 'active'
  }

  const mainTaskA = {
    title: 'Task A',
    description: 'This tasks belongs to mainProject',
    status: Task_Status_Values[2]
  }

  const mainTaskB = {
    title: 'Task B',
    description: 'This tasks belongs to mainProject',
    status: Task_Status_Values[1]
  }

  const constantTask = {
    title: 'Constant Task ',
    description: 'This tasks belongs to constantProject',
    status: Task_Status_Values[1]
  }

  beforeEach(() => {
    closeDb()

    // insert main project and all its child tasks
    const mainProjectId = insertProject(
      mainProject.title,
      mainProject.description,
      mainProject.status
    )
    insertTask(mainProjectId, mainTaskA.title, mainTaskA.description, mainTaskA.status)
    insertTask(mainProjectId, mainTaskB.title, mainTaskB.description, mainTaskB.status)

    // insert constant project and its child task
    const constantProjectId = insertProject(
      constantProject.title,
      constantProject.description,
      constantProject.status
    )
    insertTask(constantProjectId, constantTask.title, constantTask.description, constantTask.status)
  })

  test('deleting a project, also deletes all of its child tasks and does not affect other tasks', () => {
    deleteProject(mainProject.title)

    expect(getTask(mainTaskA.title)).toBeUndefined()
    expect(getTask(mainTaskB.title)).toBeUndefined()

    expect(getTask(constantTask.title)).toEqual({
      title: constantTask.title,
      description: constantTask.description,
      status: constantTask.status
    })
  })

  test('updating the title of a project, does not delete or change its child tasks', () => {
    updateTitleProject(mainProject.title, 'The new mainProject title')

    expect(getTask(mainTaskA.title)).toEqual({
      title: mainTaskA.title,
      description: mainTaskA.description,
      status: mainTaskA.status
    })

    expect(getTask(mainTaskB.title)).toEqual({
      title: mainTaskB.title,
      description: mainTaskB.description,
      status: mainTaskB.status
    })
  })
})

// ----------------------  TRIGGER TESTS  -----------------------

describe('trigger tests: update on tasks table, updates metadata table', () => {
  const storedProject = {
    id: 1,
    title: 'Stored project',
    description: 'The description',
    status: 'active'
  }
  const storedTask = {
    projectId: storedProject.id,
    title: 'Stored task',
    description: 'Task description',
    status: Task_Status_Values[1]
  }

  const successfulTaskChanges: SuccessfulChange[] = [
    {
      action: 'insert',
      sql: `INSERT INTO tasks (projectId, title, description, status) VALUES ('${storedProject.id}', 'TaskA', 'First task', '${Task_Status_Values[0]}')`
    },
    {
      action: 'update',
      sql: `UPDATE tasks SET description = 'New description' WHERE title = '${storedTask.title}'`
    },
    { action: 'delete', sql: `DELETE FROM tasks WHERE title = '${storedTask.title}'` }
  ]

  const failedTaskChanges: UnsuccessfulChange[] = [
    {
      action: 'insert',
      reason: 'the title already exists',
      sql: `INSERT INTO tasks (projectId, title, description, status) VALUES (${storedProject.id}, '${storedTask.title}', '', '${Task_Status_Values[0]}')`,
      throws: true
    },
    {
      action: 'update',
      reason: 'the status is not valid',
      sql: `UPDATE tasks SET status = 'unknown' WHERE title = '${storedTask.title}'`,
      throws: true
    },
    {
      action: 'delete',
      reason: 'no task matches',
      sql: "DELETE FROM tasks WHERE title = 'Nothing'",
      throws: false
    }
  ]

  beforeEach(() => {
    closeDb()

    getDb()
      .prepare('INSERT INTO projects (id, title, description, status) VALUES (?, ?, ?, ?)')
      .run(storedProject.id, storedProject.title, storedProject.description, storedProject.status)

    insertTask(storedProject.id, storedTask.title, storedTask.description, storedTask.status)

    setLastUpdatedAt(OLD_TIMESTAMP)
  })

  testChangesMustTrigger(successfulTaskChanges)
  testFailChangesNotTrigger(failedTaskChanges)
})
