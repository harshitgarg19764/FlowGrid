import apiClient from '../../services/api';

const readData = ({ data }) => data.data ?? data;

const readResource = (resource) => ({
  ...resource,
  id: resource.id ?? resource._id,
  type: resource.type ?? resource.category,
  isPaid: resource.isPaid ?? !resource.isFree,
  hourlyRate: resource.hourlyRate ?? resource.pricePerHour,
  organisationName: resource.organisationName ?? resource.organisationId?.name,
});

const writeResource = ({ type, isPaid, hourlyRate, ...resource }) => {
  if (type !== undefined) resource.category = type;
  if (isPaid === false) resource.pricePerHour = 0;
  else if (hourlyRate !== undefined) resource.pricePerHour = hourlyRate;
  return resource;
};

/**
 * Resource Service
 * Handles resource search, details, availability, and management
 */

export const resourceService = {
  /**
   * Get all resources with optional filters
   */
  getResources: async (filters = {}) => {
    const response = await apiClient.get('/resources', { params: filters });
    return readData(response).map(readResource);
  },

  /**
   * Get resource by ID
   */
  getResourceById: async (resourceId) => {
    const response = await apiClient.get(`/resources/${resourceId}`);
    return readResource(readData(response));
  },

  /**
   * Get resource availability for a date range
   */
  getAvailability: async (resourceId, params) => {
    const response = await apiClient.get(`/resources/${resourceId}/availability`, {
      params,
    });
    return response.data;
  },

  /**
   * Create a new resource (organisation context)
   */
  createResource: async (organisationId, resourceData) => {
    const response = await apiClient.post(
      `/organisations/${organisationId}/resources`,
      writeResource(resourceData)
    );
    return readResource(readData(response));
  },

  /**
   * Update a resource (organisation context)
   */
  updateResource: async (organisationId, resourceId, resourceData) => {
    const response = await apiClient.patch(
      `/organisations/${organisationId}/resources/${resourceId}`,
      writeResource(resourceData)
    );
    return readResource(readData(response));
  },

  /**
   * Delete a resource (organisation context)
   */
  deleteResource: async (organisationId, resourceId) => {
    const response = await apiClient.delete(
      `/organisations/${organisationId}/resources/${resourceId}`
    );
    return response.data;
  },

  /**
   * Get organisation resources
   */
  getOrganisationResources: async (organisationId, filters = {}) => {
    const response = await apiClient.get(`/organisations/${organisationId}/resources`, {
      params: filters,
    });
    return readData(response).map(readResource);
  },
};

export default resourceService;
