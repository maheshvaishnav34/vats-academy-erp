// src/modules/recommendations/recommendations.types.ts
export interface RecommendationsBaseDto { /* TODO: define fields */ }
export interface CreateRecommendationsDto extends RecommendationsBaseDto { /* TODO */ }
export interface UpdateRecommendationsDto extends Partial<RecommendationsBaseDto> { /* TODO */ }
export interface RecommendationsFilter {
  search?: string;
  page?: number;
  limit?: number;
  branchId?: string;
}
export interface RecommendationsEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  /* TODO: add entity fields */
}
