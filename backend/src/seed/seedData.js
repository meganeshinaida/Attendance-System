export const DEFAULT_PASSWORD = 'password123';

export const users = [
  {
    name: 'Mbarga Etienne',
    email: 'admin@yibs.test',
    role: 'admin',
    studentIdOrStaffId: 'ADM001',
    department: 'Administration',
  },
  {
    name: 'Dr. Ndi Charles',
    email: 'lecturer1@yibs.test',
    role: 'lecturer',
    studentIdOrStaffId: 'LEC101',
    department: 'Faculty of Business',
  },
  {
    name: 'Dr. Njoya Aïcha',
    email: 'lecturer2@yibs.test',
    role: 'lecturer',
    studentIdOrStaffId: 'LEC102',
    department: 'Faculty of Economics',
  },
  {
    name: 'Acha Sarah',
    email: 'student1@yibs.test',
    role: 'student',
    studentIdOrStaffId: 'FE21A001',
    department: 'Management',
  },
  {
    name: 'Fokou Junior',
    email: 'student2@yibs.test',
    role: 'student',
    studentIdOrStaffId: 'FE21A002',
    department: 'Accounting',
  },
  {
    name: 'Mballa Yannick',
    email: 'student3@yibs.test',
    role: 'student',
    studentIdOrStaffId: 'FE22B001',
    department: 'Economics',
  },
  {
    name: 'Tchoua Nadia',
    email: 'student4@yibs.test',
    role: 'student',
    studentIdOrStaffId: 'FE22B002',
    department: 'Marketing',
  },
  {
    name: 'Kamga Boris',
    email: 'student5@yibs.test',
    role: 'student',
    studentIdOrStaffId: 'FE23C001',
    department: 'Finance',
  },
  {
    name: 'Ngo Bell Eric',
    email: 'student6@yibs.test',
    role: 'student',
    studentIdOrStaffId: 'FE23C002',
    department: 'Accounting',
  },
  {
    name: 'Etoundi Clarisse',
    email: 'student7@yibs.test',
    role: 'student',
    studentIdOrStaffId: 'FE24D001',
    department: 'Management',
  },
  {
    name: 'Biloa Steve',
    email: 'student8@yibs.test',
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
    lecturerEmail: 'lecturer1@yibs.test',
    semester: 'Fall 2026',
    students: ['student1@yibs.test', 'student4@yibs.test', 'student7@yibs.test'],
  },
  {
    code: 'ACC101',
    name: 'Financial Accounting',
    lecturerEmail: 'lecturer1@yibs.test',
    semester: 'Fall 2026',
    students: ['student2@yibs.test', 'student6@yibs.test'],
  },
  {
    code: 'ECO301',
    name: 'International Economics',
    lecturerEmail: 'lecturer2@yibs.test',
    semester: 'Spring 2026',
    students: ['student3@yibs.test', 'student8@yibs.test'],
  },
  {
    code: 'MKT204',
    name: 'Marketing Strategy',
    lecturerEmail: 'lecturer2@yibs.test',
    semester: 'Spring 2026',
    students: ['student4@yibs.test'],
  },
  {
    code: 'FIN202',
    name: 'Corporate Finance',
    lecturerEmail: 'lecturer1@yibs.test',
    semester: 'Fall 2026',
    students: ['student5@yibs.test', 'student6@yibs.test'],
  },
];
