# Projects Api

Οι λειτουργίες (API) που προσφέρονται για τα projects.

## 1. createProject

Δημιουργεί νέο project.

### Input & Output

|            |                              |
| ---------- | ---------------------------- |
| **Input**  | `CreateProjectInput`         |
| **Output** | `Project`                    |
| **Access** | Only the logged-in **admin** |

### Errors

| Error                | When                                                              |
| -------------------- | ----------------------------------------------------------------- |
| `NotLoggedInError`   | No one is logged in.                                              |
| `NoPermissionError`  | Called by a non-admin user.                                       |
| `AlreadyExistsError` | The `title` already exists.                                       |
| `EmptyFieldError`    | No `title` is provided or `title` has only whitespace characters. |

### Τι άλλο κάνει

- Κατά την δημιουργία νέου project, το `status` ορίζεται αυτόματα σε `active`.
- Τα κενά strings, δηλαδή αυτά που περιέχουν μόνο whitespace characters, το service τα θεωρεί και τα μετατρέπει σε null.
  Παραδείγματα:
  αν δοθεί `title` = " " , το service θα το θεωρήσει **null** και θα πετάξει `EmptyFieldError`.
  αν δοθεί `description` = " ", το service θα το αποθηκεύσει στην βάση ως **null**.

## 2. editProject

Επεξεργασία του τίτλου (`title`) και της περιγραφής (`description`) ενός project.

### Input & Output

|            |                              |
| ---------- | ---------------------------- |
| **Input**  | `EditProjectInput`           |
| **Output** | `Project`                    |
| **Access** | Only the logged-in **admin** |

### Errors

| Error                | When                                                              |
| -------------------- | ----------------------------------------------------------------- |
| `NotLoggedInError`   | No one is logged in                                               |
| `NoPermissionError`  | Called by a non-admin user                                        |
| `NotFoundError`      | Project with given id not found                                   |
| `AlreadyExistsError` | The `title` is already used by another project                    |
| `EmptyFieldError`    | No `title` is provided or `title` has only whitespace characters. |

### Τι άλλο κάνει

- Τα κενά strings, δηλαδή αυτά που περιέχουν μόνο whitespace characters, το service τα θεωρεί και τα μετατρέπει σε null.
  Παραδείγματα:
  αν δοθεί `title` = " " , το service θα το θεωρήσει **null** και θα πετάξει `EmptyFieldError`.
  αν δοθεί `description` = " ", το service θα το αποθηκεύσει στην βάση ως **null**.

## 3. setStatus

Αλλάζει το `status` ενός project.

### Input & Output

|            |                              |
| ---------- | ---------------------------- |
| **Input**  | `ChangeProjectStatusInput`   |
| **Output** | `Project`                    |
| **Access** | Only the logged-in **admin** |

### Errors

| Error               | When                               |
| ------------------- | ---------------------------------- |
| `NotLoggedInError`  | No one is logged in.               |
| `NoPermissionError` | Called by a non-admin user.        |
| `NotFoundError`     | Project with given `id` not found. |
| `InvalidValueError` | Invalid `status` value is given.   |

## 4. getProjects

Επιστρέφει λίστα με όλα τα projects.

### Input & Output

|            |                                          |
| ---------- | ---------------------------------------- |
| **Input**  | -                                        |
| **Output** | `Project[]`                              |
| **Access** | Any logged-in user (admin + supervisor). |

### Errors

| Error              | When                 |
| ------------------ | -------------------- |
| `NotLoggedInError` | No one is logged in. |
