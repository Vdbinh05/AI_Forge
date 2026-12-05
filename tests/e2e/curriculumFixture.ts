import type { Page } from '@playwright/test';
import { priorCurriculumEvidence } from '../fixtures/curriculum';

export async function seedPriorCurriculumProgress(page: Page, targetId: string, omitMilestoneId?: string) {
  await page.evaluate((fixture) => new Promise<void>((resolve, reject) => {
    const opening = indexedDB.open('AIForgeV2DB');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result;
      const tx = database.transaction([
        'lessonProgress', 'codingAttempts', 'assessmentResults', 'completedProjects', 'projectMilestones',
      ], 'readwrite');
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onabort = () => {
        database.close();
        reject(tx.error);
      };
      const lessons = tx.objectStore('lessonProgress');
      for (const progress of fixture.lessonProgress) {
        const request = lessons.get(progress.lessonId);
        request.onsuccess = () => {
          lessons.put({ ...progress, ...request.result, completedReading: true });
        };
      }
      const attempts = tx.objectStore('codingAttempts');
      for (const attempt of fixture.codingAttempts) {
        attempts.put(attempt);
      }
      for (const result of fixture.assessmentResults) tx.objectStore('assessmentResults').put(result);
      for (const milestone of fixture.projectMilestones) tx.objectStore('projectMilestones').put(milestone);
      for (const id of fixture.completedProjectIds) {
        tx.objectStore('completedProjects').put({ id, completedAt: fixture.timestamp, notesVi: 'Fixture' });
      }
    };
  }), priorCurriculumEvidence(targetId, omitMilestoneId));
}
