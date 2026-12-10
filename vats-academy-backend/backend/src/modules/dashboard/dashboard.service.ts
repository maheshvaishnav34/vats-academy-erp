// ============================================================
//  src/modules/dashboard/dashboard.service.ts
//  Business logic and caching for Multi-Role Dashboards.
// ============================================================

import { dashboardRepository } from './dashboard.repository';
import { CacheService } from '../../services/cache.service';
import { ApiError } from '../../utils/ApiError';
import {
  AdminDashboardMetrics,
  BranchDashboardMetrics,
  CounsellorDashboardMetrics,
  AccountantDashboardMetrics,
  StudentDashboardMetrics,
} from './dashboard.types';

export class DashboardService {
  private readonly CACHE_TTL = 120; // 120 seconds

  async getAdminDashboard(): Promise<AdminDashboardMetrics> {
    const cacheKey = 'dashboard:admin:global';
    const cached = await CacheService.get<AdminDashboardMetrics>(cacheKey);
    if (cached) return cached;

    const metrics = await dashboardRepository.getAdminMetrics();
    await CacheService.set(cacheKey, metrics, this.CACHE_TTL);
    return metrics;
  }

  async getBranchDashboard(
    branchId: string,
    authorizedBranches?: string[] | null,
  ): Promise<BranchDashboardMetrics> {
    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(branchId)) {
      throw ApiError.forbidden('You do not have permission to view dashboard metrics for this branch');
    }

    const cacheKey = `dashboard:branch:${branchId}`;
    const cached = await CacheService.get<BranchDashboardMetrics>(cacheKey);
    if (cached) return cached;

    const metrics = await dashboardRepository.getBranchMetrics(branchId);
    await CacheService.set(cacheKey, metrics, this.CACHE_TTL);
    return metrics;
  }

  async getCounsellorDashboard(
    counsellorId: string,
    authorizedBranches?: string[] | null,
  ): Promise<CounsellorDashboardMetrics> {
    const cacheKey = `dashboard:counsellor:${counsellorId}`;
    const cached = await CacheService.get<CounsellorDashboardMetrics>(cacheKey);
    if (cached) return cached;

    const metrics = await dashboardRepository.getCounsellorMetrics(counsellorId, authorizedBranches);
    await CacheService.set(cacheKey, metrics, this.CACHE_TTL);
    return metrics;
  }

  async getAccountantDashboard(authorizedBranches?: string[] | null): Promise<AccountantDashboardMetrics> {
    const branchKey = authorizedBranches ? authorizedBranches.sort().join('-') : 'all';
    const cacheKey = `dashboard:accountant:${branchKey}`;
    const cached = await CacheService.get<AccountantDashboardMetrics>(cacheKey);
    if (cached) return cached;

    const metrics = await dashboardRepository.getAccountantMetrics(authorizedBranches);
    await CacheService.set(cacheKey, metrics, this.CACHE_TTL);
    return metrics;
  }

  async getStudentDashboard(userId: string): Promise<StudentDashboardMetrics> {
    const metrics = await dashboardRepository.getStudentMetrics(userId);
    if (!metrics) {
      throw ApiError.notFound('Student profile not found for this account');
    }
    return metrics;
  }
}

export const dashboardService = new DashboardService();
