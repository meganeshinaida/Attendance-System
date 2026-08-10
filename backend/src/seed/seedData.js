export const DEFAULT_PASSWORD = 'password123';

export const users = [
  {
    name: 'Mbarga Etienne',
    email: 'admin@yibs.edu.cm',
    role: 'admin',
    studentIdOrStaffId: 'ADM001',
    department: 'Administration',
  },
  {
    name: 'Dr. Ndi Charles',
    email: 'lecturer1@yibs.edu.cm',
    role: 'lecturer',
    studentIdOrStaffId: 'LEC101',
    department: 'Faculty of Business',
  },
  {
    name: 'Dr. Njoya Aïcha',
    email: 'lecturer2@yibs.edu.cm',
    role: 'lecturer',
    studentIdOrStaffId: 'LEC102',
    department: 'Faculty of Economics',
  },
  {
    name: 'Acha Sarah',
    email: 'student1@yibs.edu.cm',
    role: 'student',
    studentIdOrStaffId: 'FE21A001',
    department: 'Management',
  },
  {
    name: 'Fokou Junior',
    email: 'student2@yibs.edu.cm',
    role: 'student',
    studentIdOrStaffId: 'FE21A002',
    department: 'Accounting',
  },
  {
    name: 'Mballa Yannick',
    email: 'student3@yibs.edu.cm',
    role: 'student',
    studentIdOrStaffId: 'FE22B001',
    department: 'Economics',
  },
  {
    name: 'Tchoua Nadia',
    email: 'student4@yibs.edu.cm',
    role: 'student',
    studentIdOrStaffId: 'FE22B002',
    department: 'Marketing',
  },
  {
    name: 'Kamga Boris',
    email: 'student5@yibs.edu.cm',
    role: 'student',
    studentIdOrStaffId: 'FE23C001',
    department: 'Finance',
  },
  {
    name: 'Ngo Bell Eric',
    email: 'student6@yibs.edu.cm',
    role: 'student',
    studentIdOrStaffId: 'FE23C002',
    department: 'Accounting',
  },
  {
    name: 'Etoundi Clarisse',
    email: 'student7@yibs.edu.cm',
    role: 'student',
    studentIdOrStaffId: 'FE24D001',
    department: 'Management',
  },
  {
    name: 'Biloa Steve',
    email: 'student8@yibs.edu.cm',
    role: 'student',
    studentIdOrStaffId: 'FE24D002',
    department: 'Economics',
  },
];

// Course code -> array of seeded student emails enrolled in it
export const courses = [
  {
    code: 'BUS201',
    name: 'Principles of Management',
    lecturerEmail: 'lecturer1@yibs.edu.cm',
    semester: 'Fall 2026',
    students: ['student1@yibs.edu.cm', 'student4@yibs.edu.cm', 'student7@yibs.edu.cm'],
  },
  {
    code: 'ACC101',
    name: 'Financial Accounting',
    lecturerEmail: 'lecturer1@yibs.edu.cm',
    semester: 'Fall 2026',
    students: ['student2@yibs.edu.cm', 'student6@yibs.edu.cm'],
  },
  {
    code: 'ECO301',
    name: 'International Economics',
    lecturerEmail: 'lecturer2@yibs.edu.cm',
    semester: 'Spring 2026',
    students: ['student3@yibs.edu.cm', 'student8@yibs.edu.cm'],
  },
  {
    code: 'MKT204',
    name: 'Marketing Strategy',
    lecturerEmail: 'lecturer2@yibs.edu.cm',
    semester: 'Spring 2026',
    students: ['student4@yibs.edu.cm'],
  },
  {
    code: 'FIN202',
    name: 'Corporate Finance',
    lecturerEmail: 'lecturer1@yibs.edu.cm',
    semester: 'Fall 2026',
    students: ['student5@yibs.edu.cm', 'student6@yibs.edu.cm'],
  },
];
