export const Task_Status_Values = ['ToDo', 'InProgress', 'Completed', 'Cancelled'] as const
export type TaskStatus = (typeof Task_Status_Values)[number]
