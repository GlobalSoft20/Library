# Database Tables Reference

## Complete Table Structure for Library Management System

### 1. **users**
Stores all system users with role-based access control.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key (references auth.users) |
| email | TEXT | User email (unique) |
| full_name | TEXT | User's full name |
| role | TEXT | 'admin', 'librarian', or 'assistant' |
| phone | TEXT | Contact phone |
| address | TEXT | User address |
| avatar_url | TEXT | Profile picture URL |
| is_active | BOOLEAN | Account status |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 2. **school_info**
Configuration for the school/library institution.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| school_name | TEXT | Name of the institution |
| school_code | TEXT | Unique school code |
| location | TEXT | School location |
| phone | TEXT | School phone |
| email | TEXT | School email |
| website | TEXT | School website |
| principal_name | TEXT | Principal's name |
| librarian_name | TEXT | Librarian's name |
| established_year | INTEGER | Year established |
| logo_url | TEXT | School logo URL |
| description | TEXT | School description |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 3. **students**
Student enrollment records.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| admission_number | TEXT | Student ID (unique) |
| full_name | TEXT | Student's full name |
| email | TEXT | Student email |
| phone | TEXT | Student phone |
| class_level | TEXT | Grade/class level |
| date_of_birth | DATE | Date of birth |
| gender | TEXT | 'Male', 'Female', or 'Other' |
| address | TEXT | Student's address |
| parent_phone | TEXT | Parent/Guardian phone |
| profile_picture | TEXT | Profile picture URL |
| is_active | BOOLEAN | Student status |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 4. **staff**
Staff member records.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| staff_id | TEXT | Staff ID (unique) |
| full_name | TEXT | Staff member's name |
| email | TEXT | Staff email |
| phone | TEXT | Staff phone |
| position | TEXT | Job position/title |
| department | TEXT | Department name |
| date_of_joining | DATE | Start date |
| date_of_birth | DATE | Date of birth |
| gender | TEXT | 'Male', 'Female', or 'Other' |
| address | TEXT | Address |
| profile_picture | TEXT | Profile picture URL |
| is_active | BOOLEAN | Employment status |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 5. **books**
Book catalog and inventory.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| isbn | TEXT | ISBN (unique) |
| title | TEXT | Book title |
| author | TEXT | Author name |
| publisher | TEXT | Publisher name |
| publication_year | INTEGER | Year published |
| category | TEXT | Book category/genre |
| description | TEXT | Book description |
| total_copies | INTEGER | Total number of copies |
| available_copies | INTEGER | Currently available copies |
| cover_url | TEXT | Book cover image URL |
| location_shelf | TEXT | Shelf location/number |
| is_active | BOOLEAN | Book availability status |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 6. **borrowing_records**
Track active book borrowing transactions.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| book_id | UUID | Reference to books table |
| student_id | UUID | Reference to students table (nullable) |
| staff_id | UUID | Reference to staff table (nullable) |
| borrowed_by | UUID | User who processed the borrow |
| borrow_date | TIMESTAMP | Date/time of borrowing |
| due_date | DATE | Expected return date |
| expected_return_date | DATE | Calculated return date |
| status | TEXT | 'active', 'returned', 'overdue', 'lost' |
| notes | TEXT | Additional notes |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 7. **return_records**
Track completed return transactions.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| borrowing_id | UUID | Reference to borrowing_records |
| book_id | UUID | Reference to books table |
| student_id | UUID | Reference to students table (nullable) |
| staff_id | UUID | Reference to staff table (nullable) |
| return_date | TIMESTAMP | Date/time of return |
| returned_by | UUID | User who processed the return |
| book_condition | TEXT | 'good', 'fair', 'damaged', 'lost' |
| fine_amount | DECIMAL | Any fine applied |
| fine_paid | BOOLEAN | Whether fine was paid |
| notes | TEXT | Additional notes |
| created_at | TIMESTAMP | Creation timestamp |

### 8. **activity_logs**
Complete audit trail of all system activities.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | User who performed action |
| action_type | TEXT | Type of action performed |
| table_name | TEXT | Which table was affected |
| record_id | UUID | ID of affected record |
| old_data | JSONB | Previous data (for updates) |
| new_data | JSONB | New data (for creates/updates) |
| ip_address | TEXT | User's IP address |
| user_agent | TEXT | Browser/client info |
| created_at | TIMESTAMP | Action timestamp |

**Action Types:**
- book_added, book_updated, book_deleted
- borrow_created, return_created
- student_added, student_updated, student_deleted
- staff_added, staff_updated, staff_deleted
- user_added, user_updated, user_deleted
- school_info_updated

### 9. **fines**
Track overdue fees and penalties.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| borrowing_id | UUID | Reference to borrowing_records (nullable) |
| student_id | UUID | Reference to students table (nullable) |
| staff_id | UUID | Reference to staff table (nullable) |
| amount | DECIMAL | Fine amount |
| reason | TEXT | Reason for fine |
| paid | BOOLEAN | Payment status |
| paid_date | TIMESTAMP | When fine was paid |
| paid_by | UUID | User who recorded payment |
| notes | TEXT | Additional notes |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 10. **book_reservations**
Track book reservations by students/staff.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| book_id | UUID | Reference to books table |
| student_id | UUID | Reference to students table (nullable) |
| staff_id | UUID | Reference to staff table (nullable) |
| reserved_by | UUID | User who created reservation |
| reservation_date | TIMESTAMP | When reservation was made |
| status | TEXT | 'active', 'fulfilled', 'cancelled' |
| notes | TEXT | Additional notes |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

## Key Relationships

```
users
  ├── activity_logs (user_id)
  ├── borrowing_records (borrowed_by, returned_by)
  └── fines (paid_by)

books
  ├── borrowing_records (book_id)
  ├── return_records (book_id)
  ├── book_reservations (book_id)
  └── fines (through borrowing_records)

students
  ├── borrowing_records (student_id)
  ├── return_records (student_id)
  ├── fines (student_id)
  └── book_reservations (student_id)

staff
  ├── borrowing_records (staff_id)
  ├── return_records (staff_id)
  ├── fines (staff_id)
  └── book_reservations (staff_id)

borrowing_records
  ├── return_records (borrowing_id)
  └── fines (borrowing_id)
```

## Indexes Created for Performance

- `idx_users_role` - Fast role-based queries
- `idx_users_is_active` - Active user filtering
- `idx_students_admission` - Student lookup by admission number
- `idx_books_category` - Category filtering
- `idx_borrowing_status` - Borrow status queries
- `idx_borrowing_due_date` - Overdue detection
- `idx_activity_user` - User activity filtering
- `idx_activity_type` - Activity type filtering
- `idx_activity_date` - Historical queries

## Row Level Security (RLS)

All tables have RLS enabled for security. You'll need to configure policies in Supabase:
- Admins can see all data
- Librarians/Assistants can see relevant records
- Students/Staff can see their own records
