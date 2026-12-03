import { bindProjectDocumentContext, cloneDocument, deserialize, validate } from '../src/core.js';
import { MAX_PROJECT_BYTES, validateFontAssets } from '../src/fonts.js';
import { validateImageAssets } from '../src/images.js';
import { deserializeCompositionProject } from '../src/composition-project-model.js';
import { compositionDocumentFromProject } from '../src/composition-session-owner.js';

export function deserializeExportDocument(text, compositionId) {
  if (text.length > MAX_PROJECT_BYTES || Buffer.byteLength(text, 'utf8') > MAX_PROJECT_BYTES)
    throw Error('Project exceeds 50 MB');
  const project = deserializeCompositionProject(text, deserialize);
  if (compositionId === undefined) {
    if (project.compositions.length !== 1)
      throw Error('Multiple Compositions: specify --composition <id>');
    compositionId = project.compositions[0].id;
  }
  if (!project.compositions.some((composition) => composition.id === compositionId))
    throw Error(`Unknown Composition ID: ${compositionId}`);

  validateFontAssets(project.fontAssets);
  validateImageAssets(project.imageAssets);

  let selected;
  for (const composition of project.compositions) {
    // Validate every Composition through the same detached projection the owner
    // uses, bound before peer references resolve. cloneDocument shares frozen
    // registry asset identities across projections instead of copying them per ID.
    const document = validate(
      bindProjectDocumentContext(
        compositionDocumentFromProject(project, composition.id, cloneDocument),
        project,
        composition.id,
      ),
    );
    if (composition.id === compositionId) selected = document;
  }
  return selected;
}
