# Al-Saad DB-1.0 ERD Draft

**Session:** 1  
**Status:** Approved for implementation

## Core modules and primary relationships

| Module | Key relations |
|---|---|
| Accounts | Users → Profiles, Roles, Sessions, Devices |
| Quran | Surahs → Ayahs; Users → Bookmarks, Khatmah |
| Halaqat | Halaqa → Members, Supervisors, Recitations |
| Dua | Users → Dua; Rahmat → Prayers, Fatihah |
| Mosques | Mosque → Lessons, Halaqat |
| Admin | Audit, Notifications, Analytics |
