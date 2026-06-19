import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { Chart, ArcElement, DoughnutController, Tooltip, Legend, BarElement, BarController, CategoryScale, LinearScale } from 'chart.js';

import { AuthService } from '../auth.service';
import { EquipmentService } from '../equipment/equipment.service';
import { SupplierService } from '../supplier/supplier.service';
import { ShelfService } from '../shelf/shelf.service';
import { PartRequestService } from '../parts-management/part-request.service';
import { TicketService } from '../tickets/ticket.service';
import { EmployeeService } from '../employee/employee.service';
import { DepartmentService } from '../admin-dashboard/department.service';
import { SoftwareService } from '../software-management/software.service';
import { PersonalRequestService } from '../personal-requests/personal-request.service';

import { Equipment } from '../equipment/equipment.model';
import { Supplier } from '../supplier/supplier.model';
import { Shelf } from '../shelf/shelf.model';
import { PartRequest } from '../parts-management/part-request.model';
import { Ticket } from '../tickets/ticket.model';

Chart.register(ArcElement, DoughnutController, Tooltip, Legend, BarElement, BarController, CategoryScale, LinearScale);

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, BaseChartDirective],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css'
})
export class ReportsComponent implements OnInit {

  // ── Auth ────────────────────────────────────────────────────────────────
  currentUserRole: string = '';
  currentUserId: string = '';

  // ── State ───────────────────────────────────────────────────────────────
  isLoading = true;
  startDate: string = '';
  endDate: string = '';

  // ── Raw data ────────────────────────────────────────────────────────────
  equipments: Equipment[] = [];
  suppliers: Supplier[] = [];
  shelves: Shelf[] = [];
  partRequests: PartRequest[] = [];
  tickets: Ticket[] = [];
  employees: any[] = [];
  departments: any[] = [];
  softwareList: any[] = [];
  personalRequests: any[] = [];

  // ── Computed KPIs ────────────────────────────────────────────────────────
  kpis: { label: string; value: number | string; badge: string; badgeClass: string; iconClass: string; icon: string; alert?: boolean }[] = [];

  // ── Report chips ─────────────────────────────────────────────────────────
  availableReports: string[] = [];
  selectedReports: string[] = [];

  // ── Charts ───────────────────────────────────────────────────────────────
  // Chart 1
  public chart1Title = '';
  public chart1Sub = '';
  public chart1Type: any = 'bar';
  public chart1Options: ChartConfiguration['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };
  public chart1Data: ChartConfiguration['data'] = { labels: [], datasets: [] };

  // Chart 2
  public chart2Title = '';
  public chart2Sub = '';
  public chart2Type: any = 'doughnut';
  public chart2Options: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16 } } },
    cutout: '65%'
  };
  public chart2Data: ChartConfiguration<'doughnut'>['data'] = { labels: [], datasets: [] };

  // Chart 3
  public chart3Title = '';
  public chart3Sub = '';
  public chart3Type: any = 'bar';
  public chart3Options: ChartConfiguration['options'] = {
    responsive: true, maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } }, y: { grid: { display: false } } }
  };
  public chart3Data: ChartConfiguration['data'] = { labels: [], datasets: [] };

  // Chart 4
  public chart4Title = '';
  public chart4Sub = '';
  public chart4Type: any = 'bar';
  public chart4Options: ChartConfiguration['options'] = {
    responsive: true, maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: { x: { min: 0, max: 100, ticks: { callback: (val: any) => val + '%' } }, y: { grid: { display: false } } }
  };
  public chart4Data: ChartConfiguration['data'] = { labels: [], datasets: [] };

  // Top list
  topItems: { rank: number; title: string; sub: string; badge?: string; value?: string }[] = [];
  topTitle = '';

  private readonly palette = ['#3b82f6','#8b5cf6','#06b6d4','#f59e0b','#10b981','#ef4444','#ec4899','#6366f1','#14b8a6','#f97316'];

  constructor(
    private authService: AuthService,
    private equipmentService: EquipmentService,
    private supplierService: SupplierService,
    private shelfService: ShelfService,
    private partRequestService: PartRequestService,
    private ticketService: TicketService,
    private employeeService: EmployeeService,
    private departmentService: DepartmentService,
    private softwareService: SoftwareService,
    private personalRequestService: PersonalRequestService,
  ) {}

  ngOnInit(): void {
    const now = new Date();
    this.endDate = now.toISOString().split('T')[0];
    const past = new Date();
    past.setMonth(past.getMonth() - 6);
    this.startDate = past.toISOString().split('T')[0];

    const user = this.authService.getCurrentUser();
    this.currentUserRole = (user?.role || user?.roles?.[0] || '').toUpperCase();
    this.currentUserId = user?.id || user?.userId || '';

    this.setupReportChips();
    this.loadData();
  }

  // ── Role helpers ──────────────────────────────────────────────────────────
  get isStockManager(): boolean { return this.currentUserRole === 'STOCK_MANAGER' || this.currentUserRole === 'STOCKMANAGER'; }
  get isItManager(): boolean    { return this.currentUserRole === 'IT_MANAGER'    || this.currentUserRole === 'ITMANAGER'; }
  get isAdmin(): boolean        { return this.currentUserRole === 'ADMIN'; }
  get isUser(): boolean         { return this.currentUserRole === 'USER'; }
  get isTechnician(): boolean   { return this.currentUserRole === 'TECHNICIAN'; }

  get roleLabel(): string {
    if (this.isStockManager) return 'Stock Manager';
    if (this.isItManager)    return 'IT Manager';
    if (this.isAdmin)        return 'Administrator';
    if (this.isUser)         return 'User';
    if (this.isTechnician)   return 'Technician';
    return 'User';
  }

  // ── Report chips setup ────────────────────────────────────────────────────
  setupReportChips(): void {
    if (this.isStockManager) {
      this.availableReports = ['Equipment Report', 'Locations Report', 'Suppliers Report', 'Requests Report'];
    } else if (this.isItManager) {
      this.availableReports = ['Software Licences', 'Requests', 'Equipment in Use', 'Users'];
    } else if (this.isAdmin) {
      this.availableReports = ['Requests', 'Departments', 'Employees'];
    } else if (this.isUser) {
      this.availableReports = ['Requests', 'Tickets'];
    } else if (this.isTechnician) {
      this.availableReports = ['Requests', 'Tickets', 'Parts'];
    } else {
      this.availableReports = ['Requests', 'Tickets'];
    }
    this.selectedReports = [...this.availableReports];
  }

  // ── Load data ─────────────────────────────────────────────────────────────
  loadData(): void {
    this.isLoading = true;

    if (this.isStockManager) {
      this.loadStockManagerData();
    } else if (this.isItManager) {
      this.loadItManagerData();
    } else if (this.isAdmin) {
      this.loadAdminData();
    } else if (this.isUser) {
      this.loadUserData();
    } else if (this.isTechnician) {
      this.loadTechnicianData();
    } else {
      this.loadUserData();
    }
  }

  // ── STOCK MANAGER ─────────────────────────────────────────────────────────
  private loadStockManagerData(): void {
    forkJoin({
      equipments: this.equipmentService.getAllEquipment(),
      suppliers: this.supplierService.getAllSuppliers(),
      shelves: this.shelfService.getAllShelves(),
      partRequests: this.partRequestService.getAllRequests()
    }).subscribe({
      next: (res) => {
        this.equipments = res.equipments;
        this.suppliers = res.suppliers;
        this.shelves = res.shelves;
        this.partRequests = res.partRequests;
        this.buildStockManagerCharts();
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });
  }

  private buildStockManagerCharts(): void {
    const filteredEq = this.getFilteredEquipments();
    const filteredReq = this.getFilteredPartRequests();

    // KPIs
    this.kpis = [
      {
        label: 'Total Stock Value',
        value: filteredEq.reduce((s, e) => s + (e.purchasePrice || 0) * (e.qte || 1), 0).toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' TND',
        badge: 'Stock', badgeClass: 'badge-blue', iconClass: 'icon-blue',
        icon: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'
      },
      {
        label: 'Equipment in Stock',
        value: filteredEq.length,
        badge: 'Inventory', badgeClass: 'badge-green', iconClass: 'icon-green',
        icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>'
      },
      {
        label: 'Pending Requests',
        value: filteredReq.filter(r => r.status === 'PENDING').length,
        badge: 'Requests', badgeClass: 'badge-orange', iconClass: 'icon-orange',
        icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        alert: filteredReq.filter(r => r.status === 'PENDING').length > 0
      },
      {
        label: 'Shelf Stock Alerts',
        value: this.shelves.filter(s => s.currentQte < s.minQte).length,
        badge: this.shelves.filter(s => s.currentQte < s.minQte).length > 0 ? 'Critical' : 'OK',
        badgeClass: this.shelves.filter(s => s.currentQte < s.minQte).length > 0 ? 'badge-red' : 'badge-green',
        iconClass: this.shelves.filter(s => s.currentQte < s.minQte).length > 0 ? 'icon-red' : 'icon-green',
        icon: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
        alert: this.shelves.filter(s => s.currentQte < s.minQte).length > 0
      }
    ];

    // Chart 1 — Category distribution
    this.chart1Title = 'Inventory by Category';
    this.chart1Sub = 'Equipment distribution by category';
    this.chart1Type = 'bar';
    const catMap = new Map<string, number>();
    filteredEq.forEach(e => { const c = e.category || 'Uncategorized'; catMap.set(c, (catMap.get(c) || 0) + 1); });
    const sortedCat = [...catMap.entries()].sort((a, b) => b[1] - a[1]);
    this.chart1Data = {
      labels: sortedCat.map(s => s[0]),
      datasets: [{ data: sortedCat.map(s => s[1]), backgroundColor: sortedCat.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.6 }]
    };

    // Chart 2 — Type distribution (Doughnut)
    this.chart2Title = 'Distribution by Type';
    this.chart2Sub = 'IT fleet composition';
    this.chart2Type = 'doughnut';
    const typeMap = new Map<string, number>();
    filteredEq.forEach(e => { const t = e.type || 'Other'; typeMap.set(t, (typeMap.get(t) || 0) + 1); });
    const sortedType = [...typeMap.entries()].sort((a, b) => b[1] - a[1]);
    this.chart2Data = {
      labels: sortedType.map(s => s[0]),
      datasets: [{ data: sortedType.map(s => s[1]), backgroundColor: sortedType.map((_, i) => this.palette[i % this.palette.length]), borderWidth: 2, borderColor: '#ffffff' }]
    };

    // Chart 3 — Request status
    this.chart3Title = 'Part Request Status';
    this.chart3Sub = `From ${this.startDate} to ${this.endDate}`;
    this.chart3Type = 'bar';
    this.chart3Data = {
      labels: ['Pending', 'Approved', 'Rejected'],
      datasets: [{ data: [
        filteredReq.filter(r => r.status === 'PENDING').length,
        filteredReq.filter(r => r.status === 'APPROVED').length,
        filteredReq.filter(r => r.status === 'REJECTED').length
      ], backgroundColor: ['#f59e0b', '#10b981', '#ef4444'], borderRadius: 6, barPercentage: 0.5 }]
    };

    // Chart 4 — Shelf usage
    this.chart4Title = 'Shelf Usage';
    this.chart4Sub = 'Fill rate per shelf';
    this.chart4Type = 'bar';
    const shelfEntries = this.shelves.map(s => {
      const pct = s.maxQte > 0 ? Math.round((s.currentQte / s.maxQte) * 100) : 0;
      const color = s.currentQte < s.minQte ? '#ef4444' : pct > 85 ? '#f59e0b' : '#10b981';
      return { label: `Shelf ${s.nb}`, pct, color };
    });
    this.chart4Data = {
      labels: shelfEntries.map(e => e.label),
      datasets: [{ data: shelfEntries.map(e => e.pct), backgroundColor: shelfEntries.map(e => e.color), borderRadius: 6, barPercentage: 0.5 }]
    };

    // Top 5 most expensive
    this.topTitle = 'Top 5 Most Expensive Equipment';
    this.topItems = [...filteredEq].filter(e => (e.purchasePrice || 0) > 0)
      .sort((a, b) => (b.purchasePrice || 0) - (a.purchasePrice || 0)).slice(0, 5)
      .map((e, i) => ({
        rank: i + 1,
        title: e.equipmentName || e.name || 'N/A',
        sub: `${e.brand || 'N/A'} · ${e.category || 'N/A'}`,
        value: (e.purchasePrice || 0).toLocaleString('en-US') + ' TND'
      }));
  }

  // ── IT MANAGER ────────────────────────────────────────────────────────────
  private loadItManagerData(): void {
    forkJoin({
      software: this.softwareService.getAllSoftware().pipe(catchError(() => of([]))),
      personalRequests: this.personalRequestService.getPendingRequests().pipe(catchError(() => of([]))),
      allRequests: this.personalRequestService.getHistory().pipe(catchError(() => of([]))),
      equipments: this.equipmentService.getAllEquipment().pipe(catchError(() => of([]))),
      users: this.authService.getAllUsers().pipe(catchError(() => of([])))
    }).subscribe({
      next: (res) => {
        this.softwareList = res.software;
        this.personalRequests = [...res.personalRequests, ...res.allRequests];
        this.equipments = res.equipments;
        const users = res.users || [];
        this.buildItManagerCharts(users);
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });
  }

  private buildItManagerCharts(users: any[]): void {
    const inUse = this.equipments.filter(e => e.status === 'EN_USAGE' || e.status === 'IN_USE');
    const pendingReq = this.personalRequests.filter(r => r.status === 'PENDING');
    const expiringSoon = this.softwareList.filter(s => {
      if (!s.expirationDate) return false;
      const exp = new Date(s.expirationDate);
      const now = new Date();
      return exp > now && exp <= new Date(now.setMonth(now.getMonth() + 1));
    });

    // KPIs
    this.kpis = [
      {
        label: 'Total Software',
        value: this.softwareList.length,
        badge: 'Licences', badgeClass: 'badge-blue', iconClass: 'icon-blue',
        icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>'
      },
      {
        label: 'Pending Requests',
        value: pendingReq.length,
        badge: 'Requests', badgeClass: 'badge-orange', iconClass: 'icon-orange',
        icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        alert: pendingReq.length > 0
      },
      {
        label: 'Equipment in Use',
        value: inUse.length,
        badge: 'Active', badgeClass: 'badge-green', iconClass: 'icon-green',
        icon: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>'
      },
      {
        label: 'Registered Users',
        value: users.length,
        badge: 'Users', badgeClass: 'badge-blue', iconClass: 'icon-blue',
        icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
      }
    ];

    // Chart 1 — Software by type
    this.chart1Title = 'Software by Type';
    this.chart1Sub = 'Licence distribution by software type';
    this.chart1Type = 'bar';
    const swMap = new Map<string, number>();
    this.softwareList.forEach(s => { const t = s.type || 'Other'; swMap.set(t, (swMap.get(t) || 0) + 1); });
    const sortedSw = [...swMap.entries()].sort((a, b) => b[1] - a[1]);
    this.chart1Data = {
      labels: sortedSw.map(s => s[0]),
      datasets: [{ data: sortedSw.map(s => s[1]), backgroundColor: sortedSw.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.6 }]
    };

    // Chart 2 — Software status (Doughnut)
    this.chart2Title = 'Software Status';
    this.chart2Sub = 'Active vs inactive licences';
    this.chart2Type = 'doughnut';
    const activeCount = this.softwareList.filter(s => s.status === 'ACTIVE').length;
    const inactiveCount = this.softwareList.length - activeCount;
    this.chart2Data = {
      labels: ['Active', 'Inactive'],
      datasets: [{ data: [activeCount, inactiveCount], backgroundColor: ['#10b981', '#e2e8f0'], borderWidth: 2, borderColor: '#ffffff' }]
    };

    // Chart 3 — Personal request status
    this.chart3Title = 'Request Status';
    this.chart3Sub = 'Personal equipment/software requests';
    this.chart3Type = 'bar';
    this.chart3Data = {
      labels: ['Pending', 'Approved', 'Rejected'],
      datasets: [{ data: [
        this.personalRequests.filter(r => r.status === 'PENDING').length,
        this.personalRequests.filter(r => r.status === 'APPROVED').length,
        this.personalRequests.filter(r => r.status === 'REJECTED').length
      ], backgroundColor: ['#f59e0b', '#10b981', '#ef4444'], borderRadius: 6, barPercentage: 0.5 }]
    };

    // Chart 4 — Equipment in use by type
    this.chart4Title = 'Equipment in Use by Type';
    this.chart4Sub = 'Active assets distribution';
    this.chart4Type = 'bar';
    const inUseMap = new Map<string, number>();
    inUse.forEach(e => { const t = e.type || 'Other'; inUseMap.set(t, (inUseMap.get(t) || 0) + 1); });
    const sortedInUse = [...inUseMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    this.chart4Data = {
      labels: sortedInUse.map(s => s[0]),
      datasets: [{ data: sortedInUse.map(s => s[1]), backgroundColor: sortedInUse.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.5 }]
    };

    // Top — software with most seats
    this.topTitle = 'Top Software by Total Seats';
    this.topItems = [...this.softwareList].sort((a, b) => (b.totalSeats || 0) - (a.totalSeats || 0)).slice(0, 5)
      .map((s, i) => ({
        rank: i + 1,
        title: s.name,
        sub: `${s.vendor || 'N/A'} · ${s.type || 'N/A'}`,
        value: `${s.totalSeats || 0} seats`
      }));
  }

  // ── ADMIN ─────────────────────────────────────────────────────────────────
  private loadAdminData(): void {
    forkJoin({
      employees: this.employeeService.getAllEmployees().pipe(catchError(() => of([]))),
      departments: this.departmentService.getAll().pipe(catchError(() => of([]))),
      allRequests: this.personalRequestService.getHistory().pipe(catchError(() => of([]))),
      pendingRequests: this.personalRequestService.getPendingRequests().pipe(catchError(() => of([])))
    }).subscribe({
      next: (res) => {
        this.employees = res.employees;
        this.departments = res.departments;
        this.personalRequests = [...res.pendingRequests, ...res.allRequests];
        this.buildAdminCharts();
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });
  }

  private buildAdminCharts(): void {
    const pendingCount = this.personalRequests.filter(r => r.status === 'PENDING').length;

    // KPIs
    this.kpis = [
      {
        label: 'Total Employees',
        value: this.employees.length,
        badge: 'Employees', badgeClass: 'badge-blue', iconClass: 'icon-blue',
        icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
      },
      {
        label: 'Departments',
        value: this.departments.length,
        badge: 'Departments', badgeClass: 'badge-green', iconClass: 'icon-green',
        icon: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>'
      },
      {
        label: 'Pending Requests',
        value: pendingCount,
        badge: 'Requests', badgeClass: 'badge-orange', iconClass: 'icon-orange',
        icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        alert: pendingCount > 0
      },
      {
        label: 'Approved Requests',
        value: this.personalRequests.filter(r => r.status === 'APPROVED').length,
        badge: 'Approved', badgeClass: 'badge-green', iconClass: 'icon-green',
        icon: '<polyline points="20 6 9 17 4 12"/>'
      }
    ];

    // Chart 1 — Employees per department
    this.chart1Title = 'Employees per Department';
    this.chart1Sub = 'Headcount by department';
    this.chart1Type = 'bar';
    const deptMap = new Map<string, number>();
    this.employees.forEach(e => {
      const dept = e.department || e.departmentName || 'Unknown';
      deptMap.set(dept, (deptMap.get(dept) || 0) + 1);
    });
    const sortedDept = [...deptMap.entries()].sort((a, b) => b[1] - a[1]);
    this.chart1Data = {
      labels: sortedDept.map(s => s[0]),
      datasets: [{ data: sortedDept.map(s => s[1]), backgroundColor: sortedDept.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.6 }]
    };

    // Chart 2 — Request status (Doughnut)
    this.chart2Title = 'Request Status Overview';
    this.chart2Sub = 'All personal requests breakdown';
    this.chart2Type = 'doughnut';
    this.chart2Data = {
      labels: ['Pending', 'Approved', 'Rejected'],
      datasets: [{ data: [
        this.personalRequests.filter(r => r.status === 'PENDING').length,
        this.personalRequests.filter(r => r.status === 'APPROVED').length,
        this.personalRequests.filter(r => r.status === 'REJECTED').length
      ], backgroundColor: ['#f59e0b', '#10b981', '#ef4444'], borderWidth: 2, borderColor: '#ffffff' }]
    };

    // Chart 3 — Employee roles
    this.chart3Title = 'Employee Roles Distribution';
    this.chart3Sub = 'Headcount by role';
    this.chart3Type = 'bar';
    const roleMap = new Map<string, number>();
    this.employees.forEach(e => {
      const role = e.role || e.jobTitle || e.position || 'Unknown';
      roleMap.set(role, (roleMap.get(role) || 0) + 1);
    });
    const sortedRole = [...roleMap.entries()].sort((a, b) => b[1] - a[1]);
    this.chart3Data = {
      labels: sortedRole.map(s => s[0]),
      datasets: [{ data: sortedRole.map(s => s[1]), backgroundColor: sortedRole.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.5 }]
    };

    // Chart 4 — Departments size
    this.chart4Title = 'Department Size';
    this.chart4Sub = 'Employees per dept (%)';
    this.chart4Type = 'bar';
    const total = this.employees.length || 1;
    this.chart4Data = {
      labels: sortedDept.map(s => s[0]),
      datasets: [{ data: sortedDept.map(s => Math.round((s[1] / total) * 100)), backgroundColor: sortedDept.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.5 }]
    };

    // Top departments
    this.topTitle = 'Largest Departments';
    this.topItems = sortedDept.slice(0, 5).map((d, i) => ({
      rank: i + 1,
      title: d[0],
      sub: `${d[1]} employee${d[1] > 1 ? 's' : ''}`,
      value: `${Math.round((d[1] / total) * 100)}%`
    }));
  }

  // ── USER ──────────────────────────────────────────────────────────────────
  private loadUserData(): void {
    forkJoin({
      myRequests: this.personalRequestService.getMyRequests(this.currentUserId).pipe(catchError(() => of([]))),
      myTickets: this.ticketService.getTicketsByUser(this.currentUserId).pipe(catchError(() => of([])))
    }).subscribe({
      next: (res) => {
        this.personalRequests = res.myRequests;
        this.tickets = res.myTickets;
        this.buildUserCharts();
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });
  }

  private buildUserCharts(): void {
    // KPIs
    this.kpis = [
      {
        label: 'My Requests',
        value: this.personalRequests.length,
        badge: 'Total', badgeClass: 'badge-blue', iconClass: 'icon-blue',
        icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'
      },
      {
        label: 'Pending Requests',
        value: this.personalRequests.filter(r => r.status === 'PENDING').length,
        badge: 'Pending', badgeClass: 'badge-orange', iconClass: 'icon-orange',
        icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        alert: this.personalRequests.filter(r => r.status === 'PENDING').length > 0
      },
      {
        label: 'My Tickets',
        value: this.tickets.length,
        badge: 'Total', badgeClass: 'badge-blue', iconClass: 'icon-blue',
        icon: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>'
      },
      {
        label: 'Open Tickets',
        value: this.tickets.filter(t => t.status === 'Open' || t.status === 'In Progress').length,
        badge: 'Active', badgeClass: 'badge-orange', iconClass: 'icon-orange',
        icon: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>',
        alert: this.tickets.filter(t => t.status === 'Open').length > 0
      }
    ];

    // Chart 1 — Request status
    this.chart1Title = 'My Request Status';
    this.chart1Sub = 'Status of your equipment/software requests';
    this.chart1Type = 'bar';
    this.chart1Data = {
      labels: ['Pending', 'Approved', 'Rejected'],
      datasets: [{ data: [
        this.personalRequests.filter(r => r.status === 'PENDING').length,
        this.personalRequests.filter(r => r.status === 'APPROVED').length,
        this.personalRequests.filter(r => r.status === 'REJECTED').length
      ], backgroundColor: ['#f59e0b', '#10b981', '#ef4444'], borderRadius: 6, barPercentage: 0.5 }]
    };

    // Chart 2 — Ticket status (Doughnut)
    this.chart2Title = 'My Ticket Status';
    this.chart2Sub = 'Breakdown of your support tickets';
    this.chart2Type = 'doughnut';
    const statusMap = new Map<string, number>();
    this.tickets.forEach(t => { statusMap.set(t.status, (statusMap.get(t.status) || 0) + 1); });
    const sortedStatus = [...statusMap.entries()];
    this.chart2Data = {
      labels: sortedStatus.map(s => s[0]),
      datasets: [{ data: sortedStatus.map(s => s[1]), backgroundColor: sortedStatus.map((_, i) => this.palette[i % this.palette.length]), borderWidth: 2, borderColor: '#ffffff' }]
    };

    // Chart 3 — Ticket priority
    this.chart3Title = 'Ticket Priority';
    this.chart3Sub = 'Distribution by urgency';
    this.chart3Type = 'bar';
    this.chart3Data = {
      labels: ['High', 'Medium', 'Low'],
      datasets: [{ data: [
        this.tickets.filter(t => t.priority === 'High').length,
        this.tickets.filter(t => t.priority === 'Medium').length,
        this.tickets.filter(t => t.priority === 'Low').length
      ], backgroundColor: ['#ef4444', '#f59e0b', '#10b981'], borderRadius: 6, barPercentage: 0.5 }]
    };

    // Chart 4 — Ticket category
    this.chart4Title = 'Ticket Categories';
    this.chart4Sub = 'Type of issues reported';
    this.chart4Type = 'bar';
    const catMap = new Map<string, number>();
    this.tickets.forEach(t => { catMap.set(t.category, (catMap.get(t.category) || 0) + 1); });
    const sortedCat = [...catMap.entries()];
    this.chart4Data = {
      labels: sortedCat.map(s => s[0]),
      datasets: [{ data: sortedCat.map(s => s[1]), backgroundColor: sortedCat.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.5 }]
    };

    // Top tickets
    this.topTitle = 'My Recent Tickets';
    this.topItems = this.tickets.slice(0, 5).map((t, i) => ({
      rank: i + 1,
      title: t.title,
      sub: `${t.category} · ${t.priority}`,
      badge: t.status
    }));
  }

  // ── TECHNICIAN ────────────────────────────────────────────────────────────
  private loadTechnicianData(): void {
    forkJoin({
      myTickets: this.ticketService.getTicketsForTechnician(this.currentUserId).pipe(catchError(() => of([]))),
      partRequests: this.partRequestService.getAllRequests().pipe(catchError(() => of([])))
    }).subscribe({
      next: (res) => {
        this.tickets = res.myTickets;
        this.partRequests = res.partRequests;
        this.buildTechnicianCharts();
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });
  }

  private buildTechnicianCharts(): void {
    const myPartReqs = this.partRequests.filter(r => r.requesterName === this.authService.getCurrentUser()?.firstName ||
      r.requesterName === this.authService.getCurrentUser()?.name ||
      r.requesterName === this.authService.getCurrentUser()?.username ||
      true // fallback show all
    );
    const pendingReq = myPartReqs.filter(r => r.status === 'PENDING');
    const resolvedTickets = this.tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed' || t.status === 'Completed');

    // KPIs
    this.kpis = [
      {
        label: 'Assigned Tickets',
        value: this.tickets.length,
        badge: 'Total', badgeClass: 'badge-blue', iconClass: 'icon-blue',
        icon: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>'
      },
      {
        label: 'Open Tickets',
        value: this.tickets.filter(t => t.status === 'Open' || t.status === 'In Progress' || t.status === 'Diagnosing').length,
        badge: 'Active', badgeClass: 'badge-orange', iconClass: 'icon-orange',
        icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        alert: this.tickets.filter(t => t.status === 'Open').length > 0
      },
      {
        label: 'Resolved Tickets',
        value: resolvedTickets.length,
        badge: 'Done', badgeClass: 'badge-green', iconClass: 'icon-green',
        icon: '<polyline points="20 6 9 17 4 12"/>'
      },
      {
        label: 'Pending Parts',
        value: pendingReq.length,
        badge: 'Pending', badgeClass: 'badge-orange', iconClass: 'icon-orange',
        icon: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>',
        alert: pendingReq.length > 0
      }
    ];

    // Chart 1 — Ticket status
    this.chart1Title = 'My Ticket Status';
    this.chart1Sub = 'Status of assigned tickets';
    this.chart1Type = 'bar';
    const statusMap = new Map<string, number>();
    this.tickets.forEach(t => { statusMap.set(t.status, (statusMap.get(t.status) || 0) + 1); });
    const sortedStatus = [...statusMap.entries()].sort((a, b) => b[1] - a[1]);
    this.chart1Data = {
      labels: sortedStatus.map(s => s[0]),
      datasets: [{ data: sortedStatus.map(s => s[1]), backgroundColor: sortedStatus.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.6 }]
    };

    // Chart 2 — Ticket priority doughnut
    this.chart2Title = 'Ticket Priority';
    this.chart2Sub = 'Distribution by urgency level';
    this.chart2Type = 'doughnut';
    this.chart2Data = {
      labels: ['High', 'Medium', 'Low'],
      datasets: [{ data: [
        this.tickets.filter(t => t.priority === 'High').length,
        this.tickets.filter(t => t.priority === 'Medium').length,
        this.tickets.filter(t => t.priority === 'Low').length
      ], backgroundColor: ['#ef4444', '#f59e0b', '#10b981'], borderWidth: 2, borderColor: '#ffffff' }]
    };

    // Chart 3 — Part requests status
    this.chart3Title = 'Part Request Status';
    this.chart3Sub = 'Parts requested for repairs';
    this.chart3Type = 'bar';
    this.chart3Data = {
      labels: ['Pending', 'Approved', 'Rejected'],
      datasets: [{ data: [
        myPartReqs.filter(r => r.status === 'PENDING').length,
        myPartReqs.filter(r => r.status === 'APPROVED').length,
        myPartReqs.filter(r => r.status === 'REJECTED').length
      ], backgroundColor: ['#f59e0b', '#10b981', '#ef4444'], borderRadius: 6, barPercentage: 0.5 }]
    };

    // Chart 4 — Ticket categories
    this.chart4Title = 'Ticket Categories';
    this.chart4Sub = 'Types of issues assigned';
    this.chart4Type = 'bar';
    const catMap = new Map<string, number>();
    this.tickets.forEach(t => { catMap.set(t.category, (catMap.get(t.category) || 0) + 1); });
    const sortedCat = [...catMap.entries()];
    this.chart4Data = {
      labels: sortedCat.map(s => s[0]),
      datasets: [{ data: sortedCat.map(s => s[1]), backgroundColor: sortedCat.map((_, i) => this.palette[i % this.palette.length]), borderRadius: 6, barPercentage: 0.5 }]
    };

    // Top recent tickets
    this.topTitle = 'My Recent Tickets';
    this.topItems = this.tickets.slice(0, 5).map((t, i) => ({
      rank: i + 1,
      title: t.title,
      sub: `${t.category} · ${t.priority}`,
      badge: t.status
    }));
  }

  // ── Filter helpers ────────────────────────────────────────────────────────
  private getFilteredEquipments(): Equipment[] {
    if (!this.startDate || !this.endDate) return this.equipments;
    const start = new Date(this.startDate + 'T00:00:00');
    const end   = new Date(this.endDate + 'T23:59:59');
    return this.equipments.filter(e => {
      if (!e.purchaseDate) return false;
      const d = new Date(e.purchaseDate.toString());
      return d >= start && d <= end;
    });
  }

  private getFilteredPartRequests(): PartRequest[] {
    if (!this.startDate || !this.endDate) return this.partRequests;
    const start = new Date(this.startDate + 'T00:00:00');
    const end   = new Date(this.endDate + 'T23:59:59');
    return this.partRequests.filter(r => {
      if (!r.createdAt) return false;
      const d = new Date(r.createdAt);
      return d >= start && d <= end;
    });
  }

  // ── Chip toggle ───────────────────────────────────────────────────────────
  isReportSelected(report: string): boolean { return this.selectedReports.includes(report); }

  toggleReport(report: string): void {
    const idx = this.selectedReports.indexOf(report);
    if (idx > -1) { this.selectedReports.splice(idx, 1); } else { this.selectedReports.push(report); }
    if (this.selectedReports.length === 0) this.selectedReports = [...this.availableReports];
  }

  toggleAllReports(): void {
    this.selectedReports = this.selectedReports.length === this.availableReports.length ? [] : [...this.availableReports];
    if (this.selectedReports.length === 0) this.selectedReports = [...this.availableReports];
  }

  // ── Date change ───────────────────────────────────────────────────────────
  onDateRangeChange(): void {
    if (this.startDate > this.endDate) { [this.startDate, this.endDate] = [this.endDate, this.startDate]; }
    this.loadData();
  }

  refresh(): void { this.loadData(); }

  // ── Export Excel ──────────────────────────────────────────────────────────
  exportExcel(): void {
    import('xlsx').then(XLSX => {
      const wb = XLSX.utils.book_new();
      const date = new Date().toISOString().slice(0, 10);

      if (this.isStockManager) {
        if (this.isReportSelected('Equipment Report')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.getFilteredEquipments().map(e => ({
            'Name': e.equipmentName || e.name || '', 'Brand': e.brand || '', 'Category': e.category || '',
            'Type': e.type || '', 'Serial N°': e.serialNumber || '', 'Price (TND)': e.purchasePrice || 0, 'Qty': e.qte || 1, 'Status': e.status || ''
          }))), 'Equipment');
        }
        if (this.isReportSelected('Locations Report')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.shelves.map(s => ({
            'Shelf': s.nb, 'Type': s.equipmentType, 'Current': s.currentQte, 'Min': s.minQte, 'Max': s.maxQte,
            '% Usage': s.maxQte > 0 ? Math.round((s.currentQte / s.maxQte) * 100) + '%' : '0%', 'Alert': s.currentQte < s.minQte ? 'CRITICAL' : 'OK'
          }))), 'Shelves');
        }
        if (this.isReportSelected('Suppliers Report')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.suppliers.map(s => ({
            'Company': s.companyName, 'Contact': s.contactPerson, 'Email': s.email, 'Phone': s.phoneNumber, 'Rating': s.rating
          }))), 'Suppliers');
        }
        if (this.isReportSelected('Requests Report')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.getFilteredPartRequests().map(r => ({
            'Requester': r.requesterName, 'Status': r.status, 'Priority': r.priority, 'Date': r.createdAt || ''
          }))), 'Requests');
        }
      } else if (this.isItManager) {
        if (this.isReportSelected('Software Licences')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.softwareList.map(s => ({
            'Name': s.name, 'Vendor': s.vendor, 'Type': s.type, 'Status': s.status, 'Total Seats': s.totalSeats || 0
          }))), 'Software');
        }
        if (this.isReportSelected('Equipment in Use')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
            this.equipments.filter(e => e.status === 'EN_USAGE' || e.status === 'IN_USE').map(e => ({
              'Name': e.equipmentName || e.name || '', 'Type': e.type || '', 'Brand': e.brand || '', 'Status': e.status || ''
            }))
          ), 'Equipment in Use');
        }
        if (this.isReportSelected('Requests')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.personalRequests.map(r => ({
            'User': r.userName, 'Status': r.status, 'Date': r.createdAt || ''
          }))), 'Requests');
        }
      } else if (this.isAdmin) {
        if (this.isReportSelected('Employees')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.employees.map(e => ({
            'Name': `${e.firstName || ''} ${e.lastName || ''}`.trim(), 'Department': e.department || '', 'Role': e.role || e.jobTitle || '', 'Email': e.email || ''
          }))), 'Employees');
        }
        if (this.isReportSelected('Departments')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.departments.map(d => ({
            'Department': d.name, 'Manager': d.managerName || d.manager || '', 'Location': d.location || ''
          }))), 'Departments');
        }
        if (this.isReportSelected('Requests')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.personalRequests.map(r => ({
            'User': r.userName, 'Status': r.status, 'Date': r.createdAt || ''
          }))), 'Requests');
        }
      } else {
        // User & Technician
        if (this.isReportSelected('Requests')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.personalRequests.map(r => ({
            'User': r.userName, 'Status': r.status, 'Date': r.createdAt || ''
          }))), 'Requests');
        }
        if (this.isReportSelected('Tickets')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.tickets.map(t => ({
            'Title': t.title, 'Category': t.category, 'Priority': t.priority, 'Status': t.status, 'Date': t.createdAt || ''
          }))), 'Tickets');
        }
        if (this.isTechnician && this.isReportSelected('Parts')) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.partRequests.map(r => ({
            'Requester': r.requesterName, 'Status': r.status, 'Priority': r.priority, 'Date': r.createdAt || ''
          }))), 'Parts');
        }
      }

      if (wb.SheetNames.length === 0) { alert('No data to export.'); return; }
      XLSX.writeFile(wb, `report_${this.roleLabel.toLowerCase().replace(' ', '_')}_${date}.xlsx`);
    });
  }

  // ── Export PDF ────────────────────────────────────────────────────────────
  exportPdf(): void {
    const date = new Date().toISOString().slice(0, 10);
    import('jspdf').then(({ default: jsPDF }) => {
      import('jspdf-autotable').then(({ default: autoTable }) => {
        const doc = new jsPDF('l', 'mm', 'a4');
        doc.setFontSize(22); doc.setTextColor(15, 23, 42);
        doc.text(`${this.roleLabel} Report`, 14, 22);
        doc.setFontSize(10); doc.setTextColor(100, 116, 139);
        doc.text(`Generated on ${new Date().toLocaleDateString('en-US')} · Period: ${this.startDate} to ${this.endDate}`, 14, 30);

        // KPI summary
        doc.setFontSize(13); doc.setTextColor(15, 23, 42);
        doc.text('KPI Summary', 14, 44);
        autoTable(doc, {
          startY: 48,
          head: [['Indicator', 'Value']],
          body: this.kpis.map(k => [k.label, k.value.toString()]),
          theme: 'grid', headStyles: { fillColor: [30, 58, 138] }, margin: { left: 14 }
        });

        doc.save(`report_${this.roleLabel.toLowerCase().replace(' ', '_')}_${date}.pdf`);
      });
    });
  }
}
