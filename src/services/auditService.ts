import { apiService } from '../lib/api';

// Simple audit service using localStorage for now
export interface AuditOperation {
  id: string | number;
  date: string;
  type: string;
  agent: string;
  result: string;
  citizenCni?: string;
  duration?: number; // in seconds
  details?: any;
}

export const auditService = {
  // Log an operation
  async logOperation(operation: Omit<AuditOperation, 'id' | 'date'>): Promise<void> {
    try {
      // Still log to local for instant UI feedback if needed
      const auditEntry = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        ...operation
      };

      const existingAudits = this.getStoredAudits();
      existingAudits.unshift(auditEntry);
      localStorage.setItem('eyedentify_audits', JSON.stringify(existingAudits.slice(0, 100)));

      // Also send to backend
      await apiService.logTest({
        type: operation.type,
        agent: operation.agent,
        result: operation.result,
        citizenCni: operation.citizenCni,
        duration: operation.duration,
        details: operation.details
      });
    } catch (error) {
      console.error('Failed to log audit:', error);
    }
  },

  // Get stored audits from localStorage
  getStoredAudits(): AuditOperation[] {
    try {
      const stored = localStorage.getItem('eyedentify_audits');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      return [];
    }
  },

  // Get operations from backend
  async getHistory(): Promise<AuditOperation[]> {
    try {
      const response = await apiService.getHistory();
      if (response.data.success) {
        return response.data.history.map((h: any) => ({
          id: h.id,
          date: h.timestamp,
          type: h.type,
          agent: h.agent,
          result: h.result,
          citizenCni: h.citizen_cni,
          duration: h.duration,
          details: h.details
        }));
      }
      return this.getStoredAudits();
    } catch (error) {
      return this.getStoredAudits();
    }
  },

  // Get operation statistics from backend
  async getStats() {
    try {
      const response = await apiService.getStats();
      if (response.data.success) {
        const s = response.data.stats;
        return {
          total: s.total_identifications + s.total_enrollments,
          success: s.total_identifications + s.total_enrollments, // Approximation based on total
          failed: 0,
          errors: 0,
          todayCount: s.today_enrollments + s.today_identifications,
          totalCitizens: s.total_citizens,
          todayEnrollments: s.today_enrollments,
          todayIdentifications: s.today_identifications,
          successRate: s.success_rate
        };
      }
      throw new Error();
    } catch (error) {
      // Fallback to local
      const legacy = this.getOperationStats();
      return {
        ...legacy,
        totalCitizens: 0,
        todayEnrollments: 0,
        todayIdentifications: 0,
        successRate: 100
      };
    }
  },

  // Legacy local stats
  getOperationStats() {
    const operations = this.getStoredAudits();
    const today = new Date().toDateString();
    return {
      total: operations.length,
      success: operations.filter(op => op.result === 'succès').length,
      failed: operations.filter(op => op.result === 'non trouvé').length,
      errors: operations.filter(op => op.result === 'erreur').length,
      todayCount: operations.filter(op => new Date(op.date).toDateString() === today).length
    };
  }
};