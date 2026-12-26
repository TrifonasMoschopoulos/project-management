# Members Api

Οι λειτουργίες (API) που προσφέρονται για τα members.

Ένα member είναι ανεξάρτητο από έναν user και δεν συνδέεται μαζί του.

## 1. createMember

Δημιουργεί νέο member.

### Input & Output

|            |                              |
| ---------- | ---------------------------- |
| **Input**  | `CreateMemberInput`          |
| **Output** | `Member`                     |
| **Access** | Only the logged-in **admin** |

### Errors

| Error                | When                                                                      |
| -------------------- | ------------------------------------------------------------------------- |
| `NotLoggedInError`   | No one is logged in.                                                      |
| `NoPermissionError`  | Called by a non-admin user.                                               |
| `EmptyFieldError`    | No `full_name` is provided or `full_name` has only whitespace characters. |
| `InvalidValueError`  | The cleaned `full_name` has fewer than 4 or more than 30 characters.      |
| `AlreadyExistsError` | The cleaned `full_name` already exists.                                   |

### Τι άλλο κάνει

- Το service καθαρίζει το `full_name` **πριν** από κάθε έλεγχο και αποθήκευση: αφαιρεί τα κενά (whitespace characters) στην αρχή και στο τέλος, και κρατάει μόνο ένα κενό ανάμεσα στις λέξεις.
  Παράδειγμα:
  αν δοθεί `full_name` = `"  George     Papadopoulos "`, το service θα το αποθηκεύσει στην βάση ως `"George Papadopoulos"`.
- Το `Member` που επιστρέφεται περιέχει το καθαρισμένο `full_name`.
- Η σύγκριση για το αν υπάρχει ήδη το `full_name` κάνει διάκριση πεζών-κεφαλαίων, δηλαδή τα "George Papadopoulos" και "george papadopoulos" θεωρούνται διαφορετικά.

## 2. editMember

Επεξεργασία του ονόματος (`full_name`) ενός member.

### Input & Output

|            |                              |
| ---------- | ---------------------------- |
| **Input**  | `EditMemberInput`            |
| **Output** | `Member`                     |
| **Access** | Only the logged-in **admin** |

### Errors

| Error                | When                                                                      |
| -------------------- | ------------------------------------------------------------------------- |
| `NotLoggedInError`   | No one is logged in.                                                      |
| `NoPermissionError`  | Called by a non-admin user.                                               |
| `EmptyFieldError`    | No `full_name` is provided or `full_name` has only whitespace characters. |
| `InvalidValueError`  | The cleaned `full_name` has fewer than 4 or more than 30 characters.      |
| `NotFoundError`      | Member with given `id` not found.                                         |
| `AlreadyExistsError` | The cleaned `full_name` is already used by another member.                |

### Τι άλλο κάνει

- Το `full_name` καθαρίζεται και συγκρίνεται όπως στο `createMember`.
- Αν δοθεί το `full_name` που έχει ήδη το ίδιο το member, δεν πετάει `AlreadyExistsError`.

## 3. deleteMember

Διαγράφει ένα member από το σύστημα.

### Input & Output

|            |                              |
| ---------- | ---------------------------- |
| **Input**  | `DeleteMemberInput`          |
| **Output** | -                            |
| **Access** | Only the logged-in **admin** |

### Errors

| Error               | When                              |
| ------------------- | --------------------------------- |
| `NotLoggedInError`  | No one is logged in.              |
| `NoPermissionError` | Called by a non-admin user.       |
| `NotFoundError`     | Member with given `id` not found. |

## 4. getMembers

Επιστρέφει λίστα με όλα τα members.

### Input & Output

|            |                                          |
| ---------- | ---------------------------------------- |
| **Input**  | -                                        |
| **Output** | `Member[]`                               |
| **Access** | Any logged-in user (admin + supervisor). |

### Errors

| Error              | When                 |
| ------------------ | -------------------- |
| `NotLoggedInError` | No one is logged in. |
