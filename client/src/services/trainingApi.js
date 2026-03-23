import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function fetchTrainingUploadStatus(token) {
  const res = await apiClient.get('/training/upload-status', getAuthHeaders(token));
  return res.data;
}

export async function uploadTrainingFile(token, file) {
  const form = new FormData();
  form.append('file', file);
  const res = await apiClient.post('/training/upload', form, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
}

export async function fetchSupervisorCourses(token) {
  const res = await apiClient.get('/training/courses', getAuthHeaders(token));
  return res.data.items;
}

export async function createTrainingCourse(token, payload) {
  const res = await apiClient.post('/training/courses', payload, getAuthHeaders(token));
  return res.data.course;
}

export async function fetchSupervisorCourseDetail(token, courseId) {
  const res = await apiClient.get(`/training/courses/${courseId}`, getAuthHeaders(token));
  return res.data;
}

export async function patchTrainingCourseMeta(token, courseId, payload) {
  const res = await apiClient.patch(`/training/courses/${courseId}`, payload, getAuthHeaders(token));
  return res.data.course;
}

export async function saveTrainingCourseStructure(token, courseId, chapters) {
  const res = await apiClient.patch(
    `/training/courses/${courseId}/structure`,
    { chapters },
    getAuthHeaders(token),
  );
  return res.data.course;
}

export async function deleteTrainingCourse(token, courseId) {
  await apiClient.delete(`/training/courses/${courseId}`, getAuthHeaders(token));
}

export async function assignTrainingCourse(token, courseId, userIds) {
  const res = await apiClient.post(
    `/training/courses/${courseId}/assign`,
    { userIds },
    getAuthHeaders(token),
  );
  return res.data;
}

export async function fetchMyTrainingCourses(token) {
  const res = await apiClient.get('/training/my-courses', getAuthHeaders(token));
  return res.data.items;
}

export async function fetchTrainingCourseLearn(token, courseId) {
  const res = await apiClient.get(`/training/learn/${courseId}`, getAuthHeaders(token));
  return res.data;
}

export async function postTrainingLessonProgress(token, courseId, lessonId, complete) {
  const res = await apiClient.post(
    `/training/learn/${courseId}/progress`,
    { lessonId, complete },
    getAuthHeaders(token),
  );
  return res.data;
}
