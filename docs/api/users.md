# Users Api

Οι λειτουργίες (API) που προσφέρονται για τον χρήστη.

## 1. createUser

Δημιουργεί νέο χρήστη.

### Input & Output

|            |                                                                          |
| ---------- | ------------------------------------------------------------------------ |
| **Input**  | `CreateUserInput`                                                        |
| **Output** | `User`                                                                   |
| **Access** | Anyone, upon the first launch. Afterwards, only the logged-in **admin**. |

### Errors

| Error                       | When                                                                        |
| --------------------------- | --------------------------------------------------------------------------- |
| `FirstUserMustBeAdminError` | There is no admin in the database **and** input role is not admin.          |
| `NotLoggedInError`          | There is admin in the database but no user (of whatever role) is logged-in. |
| `NoPermissionError`         | Non-admin user tries to create new user.                                    |
| `EmptyFieldError`           | Username or password is empty.                                              |
| `AlreadyExistsError`        | Username already exists.                                                    |

### Τι άλλο κάνει

Όταν δημιουργηθεί ο πρώτος admin, συνδέεται απευθείας (αυτόματα), δηλαδή ο `currentUser` παίρνει τιμή.

## 2. login

Σύνδεση χρήστη

### Input & Output

|            |                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------- |
| **Input**  | `LoginInput`                                                                             |
| **Output** | `User`                                                                                   |
| **Access** | Anyone, provided there is an administrator in the database and no one else is logged in. |

### Errors

| Error                     | When                                 |
| ------------------------- | ------------------------------------ |
| `AlreadyLoggedInError`    | A user is already logged in.         |
| `EmptyFieldError`         | Username or password is empty.       |
| `InvalidCredentialsError` | Username or/and password is invalid. |

### Τι άλλο κάνει

Ενημερώνει την μεταβλητή `currentUser` ώστε να ξέρει το σύστημα ποιος είναι συνδεδεμένος.

## 3. logout

Αποσύνδεση χρήστη.

### Input & Output

|            |                               |
| ---------- | ----------------------------- |
| **Input**  | -                             |
| **Output** | -                             |
| **Access** | Every user that is logged in. |

### Errors

| Error              | When                  |
| ------------------ | --------------------- |
| `NotLoggedInError` | No user is logged in. |

### Τι άλλο κάνει

Ενημερώνει τον `currentUser` δίνοντάς του την τιμή null.

## 4. adminExists

Ελέγχει αν υπάρχει **admin** στην βάση.

### Input & Output

|            |           |
| ---------- | --------- |
| **Input**  | -         |
| **Output** | `boolean` |
| **Access** | Anyone    |
