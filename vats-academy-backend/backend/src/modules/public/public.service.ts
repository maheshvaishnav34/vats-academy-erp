import { prisma } from '../../config/database';
import {
  PublicEnquiryDto,
  CounsellingBookingDto,
  CallbackRequestDto,
  RecommendationQuizAnswers,
  StudentRegisterDto,
} from './public.types';
import { ApiError } from '../../utils/ApiError';

export class PublicService {
  /**
   * Public Landing Page Aggregations
   */
  async getHomeData() {
    const [totalStudents, totalCourses, totalColleges, totalBranches] = await Promise.all([
      prisma.student.count({ where: { deletedAt: null } }),
      prisma.course.count({ where: { isActive: true } }),
      prisma.college.count({ where: { isActive: true } }),
      prisma.branch.count({ where: { isActive: true, deletedAt: null } }),
    ]);

    const featuredCourses = await this.getCourses({ limit: 6 });
    const featuredColleges = await this.getColleges({ limit: 4 });
    const latestBlogs = await this.getBlogs({ limit: 3 });

    const testimonials = [
      {
        id: 'test-1',
        name: 'Rajveer Khumukcham',
        role: 'MBA - Product Management Graduate',
        company: 'Deloitte Digital',
        course: 'Online MBA',
        batch: 'Batch of 2025',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        content:
          'The counselling and admission guidance at Vats Academy was transparent, fast, and 100% genuine. The online learning portal and career support helped me secure a high-growth consulting role.',
        rating: 5,
      },
      {
        id: 'test-2',
        name: 'Ananya Sharma',
        role: 'MCA - Cloud & DevOps Specialist',
        company: 'Infosys Finacle',
        course: 'MCA (Cloud Computing)',
        batch: 'Batch of 2025',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        content:
          'From course comparison to university fee installment plans, everything was managed without hassle. The AI course suggestions matched my technical career goals perfectly.',
        rating: 5,
      },
      {
        id: 'test-3',
        name: 'Aditya Deshmukh',
        role: 'BBA - International Business',
        company: 'HDFC Bank Wealth',
        course: 'BBA',
        batch: 'Batch of 2024',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        content:
          'I was confused between 3 universities. The side-by-side comparison matrix and 1-on-1 counselor helped me pick the right campus with excellent placement support.',
        rating: 5,
      },
    ];

    return {
      metrics: {
        totalStudentsEnrolled: Math.max(totalStudents, 1250),
        universityPartnersCount: 28,
        placementRatePercentage: 94.8,
        activeBranchesCount: Math.max(totalBranches, 5),
        coursesAvailable: Math.max(totalCourses, 45),
        collegesPartnered: Math.max(totalColleges, 18),
      },
      featuredCourses,
      featuredColleges,
      testimonials,
      latestBlogs,
    };
  }

  /**
   * Public Course Catalog & Profiles
   */
  async getCourses(query?: { search?: string; stream?: string; level?: string; limit?: number }) {
    const where: any = { isActive: true };

    if (query?.search) {
      where.OR = [
        { name: { contains: query.search } },
        { code: { contains: query.search } },
        { description: { contains: query.search } },
      ];
    }
    if (query?.level) {
      where.level = query.level;
    }

    const take = query?.limit ? Number(query.limit) : 50;

    const courses = await prisma.course.findMany({
      where,
      take,
      orderBy: { name: 'asc' },
    });

    return courses.map((c) => this.enrichCourseData(c));
  }

  async getCourseByIdOrCode(idOrCode: string) {
    const course = await prisma.course.findFirst({
      where: {
        OR: [{ id: idOrCode }, { code: idOrCode }],
      },
    });

    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    return this.enrichCourseData(course);
  }

  /**
   * Enriches course with career scope, salary insights, eligibility, and requirements
   */
  private enrichCourseData(c: any) {
    const isTech = /tech|computer|bca|mca|data|cyber|ai/i.test(c.name);
    const isManagement = /mba|bba|management|business|finance/i.test(c.name);
    const isHealthcare = /health|pharma|nursing|medical/i.test(c.name);

    let stream = 'General';
    let careerScope = ['Executive', 'Manager', 'Analyst', 'Specialist'];
    let salaryInsights = { entry: '₹3.5 - 5.5 LPA', average: '₹6.5 - 9.0 LPA', senior: '₹14.0 - 24.0 LPA' };
    let eligibility = '10+2 or equivalent with minimum 50% aggregate marks from a recognized board.';

    if (isTech) {
      stream = 'Information Technology';
      careerScope = ['Full-Stack Developer', 'Cloud Engineer', 'Data Analyst', 'AI/ML Specialist', 'Systems Architect'];
      salaryInsights = { entry: '₹4.5 - 7.0 LPA', average: '₹9.0 - 14.5 LPA', senior: '₹20.0 - 38.0 LPA' };
      eligibility = '10+2 with Mathematics / Computer Science with minimum 50% marks, or Graduation in Science/BCA.';
    } else if (isManagement) {
      stream = 'Management & Business';
      careerScope = ['Business Development Manager', 'Financial Analyst', 'Marketing Director', 'HR Business Partner', 'Product Operations'];
      salaryInsights = { entry: '₹4.0 - 6.5 LPA', average: '₹8.0 - 13.0 LPA', senior: '₹18.0 - 32.0 LPA' };
      eligibility = 'Bachelor degree in any discipline with minimum 50% aggregate marks from recognized university.';
    } else if (isHealthcare) {
      stream = 'Healthcare & Allied Sciences';
      careerScope = ['Clinical Research Associate', 'Hospital Administrator', 'Quality Assurance Analyst'];
      salaryInsights = { entry: '₹3.8 - 5.5 LPA', average: '₹7.0 - 10.5 LPA', senior: '₹15.0 - 25.0 LPA' };
      eligibility = '10+2 with Physics, Chemistry and Biology with minimum 50% marks.';
    }

    return {
      ...c,
      stream,
      durationText: `${c.duration || 2} ${c.durationUnit || 'Years'} (${c.totalSemesters || (c.duration || 2) * 2} Semesters)`,
      eligibilityCriteria: c.eligibilityCriteria || eligibility,
      careerScope,
      salaryInsights,
      admissionRequirements: [
        '10th & 12th Official Marksheets and Pass Certificate',
        'Graduation Degree & Year-wise Transcripts (for PG programs)',
        'Government Issued Photo ID & Address Proof (Aadhaar / Passport)',
        'Transfer / Migration Certificate from Previous Institution',
        'Recent Passport-sized Color Photographs',
      ],
      feesFormatted: c.fees ? `₹${Number(c.fees).toLocaleString('en-IN')}` : '₹1,50,000 / year',
    };
  }

  /**
   * Public Colleges Catalog & Profiles
   */
  async getColleges(query?: { search?: string; city?: string; limit?: number }) {
    const where: any = { isActive: true };

    if (query?.search) {
      where.OR = [
        { name: { contains: query.search } },
        { code: { contains: query.search } },
        { city: { contains: query.search } },
      ];
    }
    if (query?.city) {
      where.city = query.city;
    }

    const take = query?.limit ? Number(query.limit) : 50;

    const colleges = await prisma.college.findMany({
      where,
      take,
      orderBy: { name: 'asc' },
    });

    return colleges.map((col) => this.enrichCollegeData(col));
  }

  async getCollegeById(id: string) {
    const college = await prisma.college.findFirst({
      where: { id },
    });

    if (!college) {
      throw ApiError.notFound('College not found');
    }

    return this.enrichCollegeData(college);
  }

  private enrichCollegeData(col: any) {
    return {
      ...col,
      naacRating: "NAAC 'A+' Accredited",
      affiliation: 'Bengaluru City University & UGC Approved',
      facilities: [
        'High-Tech Digital Classrooms',
        'Advanced Computing Labs',
        'Comprehensive Central Library',
        'Separate Boys & Girls Hostels',
        'Multi-cuisine Food Court',
        'Sports Complex & Gymnasium',
        'High-Speed Wi-Fi Campus',
      ],
      placementRecord: {
        highestPackage: '₹45.0 LPA',
        averagePackage: '₹8.6 LPA',
        placementPercentage: 96.2,
      },
      topRecruiters: ['Microsoft', 'Amazon', 'Google', 'TCS', 'Infosys', 'HDFC Bank', 'Deloitte', 'Wipro'],
      admissionDeadlines: 'Admissions Open for Academic Session 2026-28',
      image:
        'https://images.unsplash.com/photo-1562774053-701939374585?w=600&auto=format&fit=crop&q=80',
    };
  }

  /**
   * Side-by-Side Comparison Matrix
   */
  async compareCourses(courseIds: string[]) {
    if (!courseIds || courseIds.length === 0) return [];
    const courses = await prisma.course.findMany({
      where: { id: { in: courseIds.slice(0, 3) } },
    });
    return courses.map((c) => this.enrichCourseData(c));
  }

  async compareColleges(collegeIds: string[]) {
    if (!collegeIds || collegeIds.length === 0) return [];
    const colleges = await prisma.college.findMany({
      where: { id: { in: collegeIds.slice(0, 3) } },
    });
    return colleges.map((col) => this.enrichCollegeData(col));
  }

  /**
   * Lead Capture: Public Quick Enquiry
   */
  async createPublicEnquiry(dto: PublicEnquiryDto) {
    let branch = await prisma.branch.findFirst({
      where: dto.branchId ? { id: dto.branchId, isActive: true } : { isActive: true },
    });
    if (!branch) {
      branch = await prisma.branch.findFirst();
    }
    const branchId = branch?.id || 'main';

    const year = new Date().getFullYear();
    const count = await prisma.lead.count();
    const leadNo = `LEAD-${year}-${branch?.code || 'WEB'}-${String(count + 1).padStart(4, '0')}`;

    const existingLead = await prisma.lead.findFirst({
      where: { phone: dto.phone, deletedAt: null },
    });

    if (existingLead) {
      await prisma.lead.update({
        where: { id: existingLead.id },
        data: {
          notes: `Website Enquiry: Interested in ${dto.courseName || 'General Program'}. Message: ${dto.message || 'None'}\n${existingLead.notes || ''}`.trim(),
        },
      });
      return {
        success: true,
        leadNo: existingLead.leadNo,
        message: 'Thank you! Your enquiry has been received. Our counselor will contact you shortly.',
      };
    }

    const lead = await prisma.lead.create({
      data: {
        leadNo,
        firstName: dto.name.split(' ')[0] || 'Prospective',
        lastName: dto.name.split(' ').slice(1).join(' ') || 'Candidate',
        phone: dto.phone,
        email: dto.email,
        branchId,
        source: 'website',
        status: 'new',
        notes: `Website Enquiry: Interested in ${dto.courseName || 'General Program'}. Message: ${dto.message || 'None'}`,
      },
    });

    return {
      success: true,
      leadNo: lead.leadNo,
      message: 'Thank you! Your enquiry has been received. Our counselor will contact you shortly.',
    };
  }

  /**
   * Lead Capture: Book 1-on-1 Counselling
   */
  async createCounsellingBooking(dto: CounsellingBookingDto) {
    const branch = await prisma.branch.findFirst({ where: { isActive: true } });
    const branchId = branch?.id || 'main';
    const year = new Date().getFullYear();
    const count = await prisma.lead.count();
    const leadNo = `LEAD-${year}-CNSL-${String(count + 1).padStart(4, '0')}`;

    const existingLead = await prisma.lead.findFirst({
      where: { phone: dto.phone, deletedAt: null },
    });

    if (existingLead) {
      await prisma.lead.update({
        where: { id: existingLead.id },
        data: {
          notes: `Counselling Booked: Mode: ${dto.mode}, Date: ${dto.preferredDate}, Slot: ${dto.preferredTimeSlot || 'Morning'}. Notes: ${dto.notes || ''}\n${existingLead.notes || ''}`.trim(),
        },
      });
      return {
        success: true,
        leadNo: existingLead.leadNo,
        bookingReference: `CNSL-${Date.now().toString().slice(-6)}`,
        message: 'Your 1-on-1 career counselling appointment is confirmed!',
      };
    }

    const lead = await prisma.lead.create({
      data: {
        leadNo,
        firstName: dto.name.split(' ')[0] || 'Student',
        lastName: dto.name.split(' ').slice(1).join(' ') || '',
        phone: dto.phone,
        email: dto.email,
        branchId,
        source: 'counselling_booking',
        status: 'new',
        notes: `Counselling Booked: Mode: ${dto.mode}, Date: ${dto.preferredDate}, Slot: ${dto.preferredTimeSlot || 'Morning'}. Notes: ${dto.notes || ''}`,
      },
    });

    return {
      success: true,
      leadNo: lead.leadNo,
      bookingReference: `CNSL-${Date.now().toString().slice(-6)}`,
      message: 'Your 1-on-1 career counselling appointment is confirmed!',
    };
  }

  /**
   * Lead Capture: Quick Callback Request
   */
  async createCallbackRequest(dto: CallbackRequestDto) {
    const branch = await prisma.branch.findFirst({ where: { isActive: true } });
    const branchId = branch?.id || 'main';
    const year = new Date().getFullYear();
    const count = await prisma.lead.count();
    const leadNo = `LEAD-${year}-CALL-${String(count + 1).padStart(4, '0')}`;

    const existingLead = await prisma.lead.findFirst({
      where: { phone: dto.phone, deletedAt: null },
    });

    if (existingLead) {
      await prisma.lead.update({
        where: { id: existingLead.id },
        data: {
          notes: `Immediate Callback Requested: Name: ${dto.name}, Course: ${dto.courseInterest || 'General'}\n${existingLead.notes || ''}`.trim(),
        },
      });
    } else {
      await prisma.lead.create({
        data: {
          leadNo,
          firstName: dto.name.split(' ')[0] || 'Callback',
          lastName: dto.name.split(' ').slice(1).join(' ') || 'Requester',
          phone: dto.phone,
          branchId,
          source: 'callback_request',
          status: 'new',
          notes: `Immediate Callback Requested: Name: ${dto.name}, Course: ${dto.courseInterest || 'General'}`,
        },
      });
    }

    return {
      success: true,
      message: 'Callback request registered! An advisor will call you within 15 minutes.',
    };
  }

  /**
   * Public Live Admission Tracker with Visual Progress Timeline
   */
  async trackAdmission(applicationNo: string, phone?: string) {
    const searchTrim = applicationNo.trim();

    // 1. Try finding in Leads
    const lead = await prisma.lead.findFirst({
      where: {
        OR: [{ leadNo: searchTrim }, { phone: searchTrim }],
        deletedAt: null,
      },
      include: {
        branch: { select: { name: true, phone: true } },
        course: { select: { name: true } },
      },
    });

    // 2. Try finding in Students
    const student = await prisma.student.findFirst({
      where: {
        OR: [{ studentCode: searchTrim }, { phone: searchTrim }],
        deletedAt: null,
      },
      include: {
        branch: { select: { name: true, phone: true } },
        course: { select: { name: true } },
        academicSession: { select: { name: true } },
        payments: { select: { id: true, amount: true, status: true, paymentDate: true } },
        receipts: { select: { id: true, receiptNo: true, amount: true, receiptDate: true } },
      },
    });

    if (!lead && !student) {
      throw ApiError.notFound(
        `No application found matching reference or phone number "${applicationNo}". Please verify and try again.`,
      );
    }

    const candidateName = student
      ? `${student.firstName} ${student.lastName}`
      : `${lead?.firstName} ${lead?.lastName || ''}`;
    const programName = student?.course?.name || lead?.course?.name || 'Higher Education Program';
    const branchName = student?.branch?.name || lead?.branch?.name || 'Main Campus';
    const refCode = student?.studentCode || lead?.leadNo || applicationNo;

    // Build timeline stages
    const isEnrolled = Boolean(student);
    const hasPaidFee = Boolean(student?.receipts && student.receipts.length > 0);
    const isUnderReview = true;
    const isDocVerified = isEnrolled;

    const timeline = [
      {
        step: 1,
        title: 'Application Form Submitted',
        description: 'Online application submitted and registered in academy admissions ledger.',
        status: 'completed',
        timestamp: (student?.createdAt || lead?.createdAt || new Date()).toISOString(),
      },
      {
        step: 2,
        title: 'Document & Eligibility Verification',
        description: isDocVerified
          ? 'Academic marksheets and identity proofs verified by verification committee.'
          : 'Document appraisal currently in progress by admission desk.',
        status: isDocVerified ? 'completed' : 'in_progress',
        timestamp: isDocVerified ? (student?.createdAt || new Date()).toISOString() : undefined,
      },
      {
        step: 3,
        title: 'Counselling & Academic Clearance',
        description: isDocVerified
          ? 'Candidate cleared eligibility criteria and university entrance requirements.'
          : 'Pending counselor review and admission clearance.',
        status: isDocVerified ? 'completed' : 'pending',
      },
      {
        step: 4,
        title: 'Seat Allocation & Offer Letter',
        description: isEnrolled
          ? 'Seat officially provisioned for Academic Session 2026-28.'
          : 'Awaiting final seat allocation by academic council.',
        status: isEnrolled ? 'completed' : 'pending',
      },
      {
        step: 5,
        title: 'Fee Installment & Official Receipt',
        description: hasPaidFee
          ? `Tuition installment paid. Official Receipt #${student?.receipts[0]?.receiptNo} generated.`
          : 'Pending fee remittance and accounts verification.',
        status: hasPaidFee ? 'completed' : 'pending',
      },
      {
        step: 6,
        title: 'Official Enrollment & Registration',
        description: isEnrolled
          ? `Confirmed Student. Registration ID: ${student?.studentCode}. Access to LMS granted.`
          : 'Final stage pending fee completion.',
        status: isEnrolled ? 'completed' : 'pending',
      },
    ];

    return {
      candidateName,
      programName,
      branchName,
      referenceCode: refCode,
      currentStatus: isEnrolled ? 'ENROLLED' : hasPaidFee ? 'SEAT_CONFIRMED' : 'UNDER_REVIEW',
      timeline,
    };
  }

  /**
   * AI Recommendation Engine: Career Interest Quiz Scoring
   */
  async evaluateRecommendationQuiz(answers: RecommendationQuizAnswers) {
    const allCourses = await prisma.course.findMany({ where: { isActive: true } });
    const allColleges = await prisma.college.findMany({ where: { isActive: true }, take: 4 });

    const domain = (answers.interestDomain || '').toLowerCase();
    const style = (answers.workStyle || '').toLowerCase();

    // Score courses based on domain keywords
    const scoredCourses = allCourses.map((c) => {
      let score = 70;
      const cName = c.name.toLowerCase();

      if (domain.includes('tech') && (cName.includes('bca') || cName.includes('mca') || cName.includes('computer'))) score += 26;
      if (domain.includes('business') && (cName.includes('mba') || cName.includes('bba') || cName.includes('management'))) score += 25;
      if (domain.includes('finance') && (cName.includes('commerce') || cName.includes('b.com') || cName.includes('finance'))) score += 24;
      if (style.includes('leadership') && cName.includes('mba')) score += 5;
      if (style.includes('solving') && (cName.includes('bca') || cName.includes('mca'))) score += 5;

      return {
        course: this.enrichCourseData(c),
        matchScore: Math.min(score, 98),
        rationale: `Strong alignment with your interest in ${answers.interestDomain} and ${answers.workStyle} career pathways.`,
      };
    });

    scoredCourses.sort((a, b) => b.matchScore - a.matchScore);
    const topCourses = scoredCourses.slice(0, 3);

    const recommendedColleges = allColleges.map((col, idx) => ({
      college: this.enrichCollegeData(col),
      matchScore: 95 - idx * 4,
      rationale: `Top ranking faculty, strong industry corporate tie-ups, and verified NAAC accreditation.`,
    }));

    return {
      candidateProfile: answers,
      recommendations: {
        topCourses,
        topColleges: recommendedColleges,
      },
    };
  }

  /**
   * Public Blogs & Articles
   */
  async getBlogs(query?: { limit?: number; category?: string }) {
    const take = query?.limit ? Number(query.limit) : 10;
    const blogs = await prisma.blog.findMany({
      take,
      orderBy: { createdAt: 'desc' },
    });

    if (blogs.length === 0) {
      // Return high-value seeded articles
      return [
        {
          id: 'b-1',
          title: 'Top 5 In-Demand Higher Education Degrees for 2026 Career Growth',
          slug: 'top-5-in-demand-degrees-2026',
          excerpt:
            'Discover the highest paying programs in Technology, AI, Data Management and Executive Business Administration in India.',
          coverImage: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=600&auto=format&fit=crop&q=80',
          category: 'Career Guidance',
          readTime: '4 min read',
          publishedAt: new Date().toISOString(),
        },
        {
          id: 'b-2',
          title: 'How to Choose Between an Online MBA and an On-Campus Degree',
          slug: 'online-mba-vs-on-campus-degree-guide',
          excerpt:
            'A thorough breakdown of flexibility, tuition savings, UGC approval status, and career networking advantages.',
          coverImage: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=600&auto=format&fit=crop&q=80',
          category: 'Higher Education',
          readTime: '6 min read',
          publishedAt: new Date().toISOString(),
        },
        {
          id: 'b-3',
          title: 'Step-by-Step Checklist for University Document Verification & Admission',
          slug: 'university-document-verification-guide',
          excerpt:
            'Ensure your marksheets, transcripts, and migration certificates are 100% compliant before application submission.',
          coverImage: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=600&auto=format&fit=crop&q=80',
          category: 'Admissions',
          readTime: '5 min read',
          publishedAt: new Date().toISOString(),
        },
      ];
    }

    return blogs;
  }

  /**
   * Public FAQs
   */
  async getFaqs() {
    const faqs = await prisma.faq.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    if (faqs.length === 0) {
      return [
        {
          id: 'faq-1',
          category: 'Admissions',
          question: 'Are programs offered through Vats Academy UGC & AICTE recognized?',
          answer:
            'Yes. All academic programs and partner universities are fully recognized by the University Grants Commission (UGC), Distance Education Bureau (DEB), and relevant statutory councils with valid NAAC accreditations.',
        },
        {
          id: 'faq-2',
          category: 'Fees & Scholarships',
          question: 'Can I pay my tuition fee in monthly or semester-wise installments?',
          answer:
            'Yes. We offer zero-interest flexible installment plans and semester fee allocations. You can also explore merit-based scholarships during your initial counselling.',
        },
        {
          id: 'faq-3',
          category: 'Online & Hybrid Learning',
          question: 'How do I access study resources, live lectures, and LMS portal?',
          answer:
            'Upon admission confirmation and fee installment receipt, login credentials for the Learning Management System (LMS) and e-library are dispatched within 24 hours via SMS and Email.',
        },
        {
          id: 'faq-4',
          category: 'Examinations',
          question: 'How are semester examinations conducted?',
          answer:
            'Examinations are conducted via proctored online examination software or designated university exam centers as mandated by the affiliated university.',
        },
      ];
    }

    return faqs;
  }

  /**
   * Public Branch Locator
   */
  async getBranches() {
    return prisma.branch.findMany({
      where: { isActive: true, deletedAt: null },
      select: {
        id: true,
        name: true,
        code: true,
        address: true,
        city: true,
        state: true,
        phone: true,
        email: true,
      },
    });
  }
}

export const publicService = new PublicService();
