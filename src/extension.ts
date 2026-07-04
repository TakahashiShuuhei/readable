import * as vscode from 'vscode';
import { formatLiteral } from './core/format';
import { runAllDecodeConversions } from './core/decodeConvert';
import type { DecodeSectionResult } from './core/types';

const RESULT_SCHEME = 'readable-result';

/** Serves the throwaway "Decode / Convert" result documents. Being a virtual, provider-backed
 * document (rather than an untitled one) means VS Code treats it as read-only with no dirty
 * state, so closing the tab never prompts to save. */
class DecodeResultContentProvider implements vscode.TextDocumentContentProvider {
  private readonly contents = new Map<string, string>();

  set(uri: vscode.Uri, content: string): void {
    this.contents.set(uri.toString(), content);
  }

  provideTextDocumentContent(uri: vscode.Uri): string {
    return this.contents.get(uri.toString()) ?? '';
  }
}

function getSelectedText(editor: vscode.TextEditor): string | undefined {
  if (editor.selection.isEmpty) {
    return undefined;
  }
  return editor.document.getText(editor.selection);
}

function renderDecodeResults(sections: DecodeSectionResult[]): string {
  return sections
    .map((section) => {
      const status = section.failed ? ' (failed)' : '';
      const note = section.note ? `// ${section.note}\n` : '';
      return `=== ${section.label}${status} ===\n${note}${section.output}`;
    })
    .join('\n\n');
}

export function activate(context: vscode.ExtensionContext) {
  const decodeResultProvider = new DecodeResultContentProvider();
  let decodeResultCounter = 0;

  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider(RESULT_SCHEME, decodeResultProvider),

    vscode.commands.registerCommand('readable.format', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }
      const text = getSelectedText(editor);
      if (text === undefined) {
        vscode.window.showErrorMessage('Readable: select some text first.');
        return;
      }

      const result = formatLiteral(text);
      if (!result.ok || result.value === undefined) {
        vscode.window.showErrorMessage(`Readable: ${result.error}`);
        return;
      }

      const value = result.value;
      await editor.edit((editBuilder) => {
        editBuilder.replace(editor.selection, value);
      });
    }),

    vscode.commands.registerCommand('readable.decodeConvert', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }
      const text = getSelectedText(editor);
      if (text === undefined) {
        vscode.window.showErrorMessage('Readable: select some text first.');
        return;
      }

      const content = renderDecodeResults(runAllDecodeConversions(text));
      decodeResultCounter += 1;
      const uri = vscode.Uri.parse(`${RESULT_SCHEME}:/Readable Decode Result ${decodeResultCounter}.txt`);
      decodeResultProvider.set(uri, content);

      const document = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(document, { preview: false });
    }),
  );
}

export function deactivate() {}
