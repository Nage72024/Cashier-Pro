import axios from 'axios';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';

export interface ActivationRequest {
  machineId: string;
  licenseKey: string;
}

export interface ActivationResponse {
  success: boolean;
  valid: boolean;
  planType?: string;
  expiryDate?: string;
  message?: string;
}

export class LicenseApiClient {
  private apiUrl: string;
  private timeout: number;

  constructor() {
    this.apiUrl = env.LICENSE_API_URL;
    this.timeout = env.LICENSE_API_TIMEOUT;
  }

  async activate(machineId: string, licenseKey: string): Promise<ActivationResponse> {
    try {
      logger.info('Attempting license activation', { machineId });

      const response = await axios.post<ActivationResponse>(
        this.apiUrl,
        {
          machineId,
          licenseKey,
        },
        {
          timeout: this.timeout,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      logger.info('License activation response received', {
        success: response.data.success,
        valid: response.data.valid,
      });

      return response.data;
    } catch (error: any) {
      logger.error('License activation failed', {
        error: error.message,
        machineId,
      });

      // Handle network errors
      if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        return {
          success: false,
          valid: false,
          message: 'Cannot connect to activation server. Please check your internet connection.',
        };
      }

      // Handle timeout
      if (error.code === 'ECONNABORTED') {
        return {
          success: false,
          valid: false,
          message: 'Activation request timed out. Please try again.',
        };
      }

      // Handle API errors
      if (error.response?.data) {
        return {
          success: false,
          valid: false,
          message: error.response.data.message || 'Invalid license key',
        };
      }

      return {
        success: false,
        valid: false,
        message: 'An unexpected error occurred during activation',
      };
    }
  }

  async verify(machineId: string, activationKey: string): Promise<ActivationResponse> {
    try {
      const response = await axios.post<ActivationResponse>(
        `${this.apiUrl}/verify`,
        {
          machineId,
          activationKey,
        },
        {
          timeout: this.timeout,
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error('License verification failed', { error: error.message });
      
      // Return cached status on verification failure
      return {
        success: false,
        valid: false,
        message: 'Could not verify license online',
      };
    }
  }
}

export const licenseApiClient = new LicenseApiClient();


