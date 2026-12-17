/**
 * Tests for the Bulk GitHub Repository Settings Action
 */

import { jest } from '@jest/globals';
import { createHash } from 'crypto';
import * as nodePath from 'path';

// Mock the @actions/core module
const mockCore = {
  getInput: jest.fn(),
  getBooleanInput: jest.fn(name => {
    const val = mockCore.getInput(name);
    const normalizedVal = val.trim().toLowerCase();
    if (normalizedVal === 'true') return true;
    if (normalizedVal === 'false') return false;
    throw new TypeError(`Input does not meet YAML 1.2 "Core Schema" specification: ${name}`);
  }),
  setOutput: jest.fn(),
  setFailed: jest.fn(),
  info: jest.fn(),
  warning: jest.fn(),
  debug: jest.fn(),
  setSecret: jest.fn(),
  summary: {
    addHeading: jest.fn().mockReturnThis(),
    addRaw: jest.fn().mockReturnThis(),
    addTable: jest.fn().mockReturnThis(),
    write: jest.fn().mockResolvedValue(undefined)
  }
};

// Mock octokit instance
const mockOctokit = {
  rest: {
    repos: {
      get: jest.fn(),
      update: jest.fn(),
      listForAuthenticatedUser: jest.fn(),
      listForUser: jest.fn(),
      listForOrg: jest.fn(),
      replaceAllTopics: jest.fn(),
      getAllTopics: jest.fn(),
      getContent: jest.fn(),
      createOrUpdateFileContents: jest.fn(),
      getRepoRulesets: jest.fn(),
      getRepoRuleset: jest.fn(),
      createRepoRuleset: jest.fn(),
      updateRepoRuleset: jest.fn(),
      deleteRepoRuleset: jest.fn(),
      listAutolinks: jest.fn(),
      createAutolink: jest.fn(),
      deleteAutolink: jest.fn()
    },
    codeScanning: {
      updateDefaultSetup: jest.fn(),
      getDefaultSetup: jest.fn()
    },
    orgs: {
      get: jest.fn()
    },
    git: {
      getRef: jest.fn(),
      createRef: jest.fn(),
      updateRef: jest.fn(),
      deleteRef: jest.fn(),
      getCommit: jest.fn(),
      getTree: jest.fn(),
      getBlob: jest.fn(),
      createBlob: jest.fn(),
      createTree: jest.fn(),
      createCommit: jest.fn()
    },
    issues: {
      listLabelsForRepo: jest.fn(),
      createLabel: jest.fn(),
      updateLabel: jest.fn(),
      createComment: jest.fn()
    },
    pulls: {
      list: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    users: {
      getAuthenticated: jest.fn(),
      getByUsername: jest.fn()
    },
    teams: {
      getByName: jest.fn()
    },
    apps: {
      getAuthenticated: jest.fn(),
      listReposAccessibleToInstallation: jest.fn()
    }
  },
  request: jest.fn(),
  paginate: jest.fn(),
  graphql: jest.fn(),
  hook: {
    before: jest.fn()
  }
};

// Mock fs module - use a real implementation that tracks test content
const mockFs = {
  readFileSync: jest.fn(),
  lstatSync: jest.fn(),
  readdirSync: jest.fn(),
  readlinkSync: jest.fn()
};

// Mock yaml module - use a real implementation that tracks test content
const mockYaml = {
  load: jest.fn()
};

// Action.yml content for mocking - this represents the inputs that should be considered valid
const mockActionYmlContent = `
name: 'Bulk GitHub Repository Settings Sync'
inputs:
  github-token:
    description: 'GitHub token'
  github-api-url:
    description: 'GitHub API URL'
  repositories:
    description: 'Repositories'
  repositories-file:
    description: 'Repositories file'
  owner:
    description: 'Owner'
  allow-squash-merge:
    description: 'Allow squash merge'
  squash-merge-commit-title:
    description: 'Squash merge commit title'
  squash-merge-commit-message:
    description: 'Squash merge commit message'
  allow-merge-commit:
    description: 'Allow merge commit'
  merge-commit-title:
    description: 'Merge commit title'
  merge-commit-message:
    description: 'Merge commit message'
  allow-rebase-merge:
    description: 'Allow rebase merge'
  allow-auto-merge:
    description: 'Allow auto merge'
  delete-branch-on-merge:
    description: 'Delete branch on merge'
  allow-update-branch:
    description: 'Allow update branch'
  wiki:
    description: 'Repository wiki'
  projects:
    description: 'Repository projects'
  immutable-releases:
    description: 'Immutable releases'
  code-scanning:
    description: 'Code scanning'
  enable-default-code-scanning:
    description: 'Enable default code scanning (deprecated)'
  secret-scanning:
    description: 'Secret scanning'
  secret-scanning-push-protection:
    description: 'Secret scanning push protection'
  private-vulnerability-reporting:
    description: 'Private vulnerability reporting'
  dependabot-alerts:
    description: 'Dependabot alerts'
  dependabot-security-updates:
    description: 'Dependabot security updates'
  topics:
    description: 'Topics'
  dependabot-yml:
    description: 'Dependabot yml'
  dependabot-pr-title:
    description: 'Dependabot PR title'
  gitignore:
    description: 'Gitignore'
  gitignore-pr-title:
    description: 'Gitignore PR title'
  rulesets-file:
    description: 'Rulesets file'
  delete-unmanaged-rulesets:
    description: 'Delete unmanaged rulesets'
  actions-settings-file:
    description: 'Actions settings file'
  pull-request-template:
    description: 'Pull request template'
  pull-request-template-pr-title:
    description: 'Pull request template PR title'
  workflow-files:
    description: 'Workflow files'
  workflow-files-pr-title:
    description: 'Workflow files PR title'
  file-sync-source:
    description: 'File sync source'
  file-sync-target:
    description: 'File sync target'
  autolinks-file:
    description: 'Autolinks file'
  labels:
    description: 'Label names'
  labels-file:
    description: 'Labels file'
  actions-sha-pinning-required:
    description: 'Actions SHA pinning required'
  actions-default-workflow-permissions:
    description: 'Default workflow permissions'
  actions-can-approve-pull-request-reviews:
    description: 'Actions can approve pull requests'
  environments:
    description: 'Comma-separated environment names'
  environments-file:
    description: 'Environments file'
  delete-unmanaged-environments:
    description: 'Delete unmanaged environments'
  copilot-instructions-md:
    description: 'Copilot instructions md'
  copilot-instructions-pr-title:
    description: 'Copilot instructions PR title'
  codeowners:
    description: 'Codeowners file'
  codeowners-target-path:
    description: 'Codeowners target path'
  codeowners-pr-title:
    description: 'Codeowners PR title'
  package-json-file:
    description: 'Package json file'
  package-json-sync-scripts:
    description: 'Sync scripts'
  package-json-sync-engines:
    description: 'Sync engines'
  package-json-pr-title:
    description: 'Package json PR title'
  dry-run:
    description: 'Dry run'
  write-job-summary:
    description: 'Write job summary'
  summary-heading:
    description: 'Custom job summary heading'
  custom-property-name:
    description: 'Custom property name'
  custom-property-value:
    description: 'Custom property value'
  base-path:
    description: 'Base path'
`;

const mockActionYmlParsed = {
  name: 'Bulk GitHub Repository Settings Sync',
  inputs: {
    'github-token': { description: 'GitHub token' },
    'github-api-url': { description: 'GitHub API URL' },
    repositories: { description: 'Repositories' },
    'repositories-file': { description: 'Repositories file' },
    owner: { description: 'Owner' },
    'allow-squash-merge': { description: 'Allow squash merge' },
    'squash-merge-commit-title': { description: 'Squash merge commit title' },
    'squash-merge-commit-message': { description: 'Squash merge commit message' },
    'allow-merge-commit': { description: 'Allow merge commit' },
    'merge-commit-title': { description: 'Merge commit title' },
    'merge-commit-message': { description: 'Merge commit message' },
    'allow-rebase-merge': { description: 'Allow rebase merge' },
    'allow-auto-merge': { description: 'Allow auto merge' },
    'delete-branch-on-merge': { description: 'Delete branch on merge' },
    'allow-update-branch': { description: 'Allow update branch' },
    wiki: { description: 'Repository wiki' },
    projects: { description: 'Repository projects' },
    'immutable-releases': { description: 'Immutable releases' },
    'code-scanning': { description: 'Code scanning' },
    'enable-default-code-scanning': { description: 'Enable default code scanning (deprecated)' },
    'secret-scanning': { description: 'Secret scanning' },
    'secret-scanning-push-protection': { description: 'Secret scanning push protection' },
    'private-vulnerability-reporting': { description: 'Private vulnerability reporting' },
    'dependabot-alerts': { description: 'Dependabot alerts' },
    'dependabot-security-updates': { description: 'Dependabot security updates' },
    topics: { description: 'Topics' },
    'dependabot-yml': { description: 'Dependabot yml' },
    'dependabot-pr-title': { description: 'Dependabot PR title' },
    gitignore: { description: 'Gitignore' },
    'gitignore-pr-title': { description: 'Gitignore PR title' },
    'rulesets-file': { description: 'Rulesets file' },
    'delete-unmanaged-rulesets': { description: 'Delete unmanaged rulesets' },
    'actions-settings-file': { description: 'Actions settings file' },
    'pull-request-template': { description: 'Pull request template' },
    'pull-request-template-pr-title': { description: 'Pull request template PR title' },
    'workflow-files': { description: 'Workflow files' },
    'workflow-files-pr-title': { description: 'Workflow files PR title' },
    'file-sync-source': { description: 'File sync source' },
    'file-sync-target': { description: 'File sync target' },
    'autolinks-file': { description: 'Autolinks file' },
    labels: { description: 'Label names' },
    'labels-file': { description: 'Labels file' },
    'actions-sha-pinning-required': { description: 'Actions SHA pinning required' },
    'actions-default-workflow-permissions': { description: 'Default workflow permissions' },
    'actions-can-approve-pull-request-reviews': { description: 'Actions can approve pull requests' },
    environments: { description: 'Comma-separated environment names' },
    'environments-file': { description: 'Environments file' },
    'delete-unmanaged-environments': { description: 'Delete unmanaged environments' },
    'copilot-instructions-md': { description: 'Copilot instructions md' },
    'copilot-instructions-pr-title': { description: 'Copilot instructions PR title' },
    codeowners: { description: 'Codeowners file' },
    'codeowners-target-path': { description: 'Codeowners target path' },
    'codeowners-pr-title': { description: 'Codeowners PR title' },
    'package-json-file': { description: 'Package json file' },
    'package-json-sync-scripts': { description: 'Sync scripts' },
    'package-json-sync-engines': { description: 'Sync engines' },
    'package-json-pr-title': { description: 'Package json PR title' },
    'dry-run': { description: 'Dry run' },
    'write-job-summary': { description: 'Write job summary' },
    'summary-heading': { description: 'Custom job summary heading' }
  }
};

// Track test-specific mock content
let testMockFiles = {};
let testMockYamlResults = {};

// Setup default mock implementations for fs and yaml that handle action.yml
function setupDefaultMocks() {
  // Reset test-specific content
  testMockFiles = {};
  testMockYamlResults = {};

  // Default fs.readFileSync that handles action.yml and test files
  mockFs.readFileSync.mockImplementation((filePath, _encoding) => {
    if (typeof filePath === 'string' && filePath.endsWith('action.yml')) {
      return mockActionYmlContent;
    }
    // Check if there's test-specific content for this path
    if (testMockFiles[filePath]) {
      return testMockFiles[filePath];
    }
    // Return the default test content if set
    if (testMockFiles['__default__']) {
      return testMockFiles['__default__'];
    }
    return '';
  });

  // Default yaml.load that handles action.yml parsed content and test content
  mockYaml.load.mockImplementation(content => {
    if (content === mockActionYmlContent) {
      return mockActionYmlParsed;
    }
    // Check if there's test-specific parsed result for this content
    if (testMockYamlResults[content]) {
      return testMockYamlResults[content];
    }
    // Return the default test yaml if set
    if (testMockYamlResults['__default__']) {
      return testMockYamlResults['__default__'];
    }
    return {};
  });
}

// Helper functions for tests to set mock content without breaking action.yml handling
function setMockFileContent(content, filePath = '__default__') {
  testMockFiles[filePath] = content;
}

function setMockYamlContent(result, forContent = '__default__') {
  testMockYamlResults[forContent] = result;
}

// Mock the modules before importing the main module
jest.unstable_mockModule('@actions/core', () => mockCore);
jest.unstable_mockModule('@octokit/rest', () => ({
  Octokit: jest.fn(() => mockOctokit)
}));
jest.unstable_mockModule('fs', () => mockFs);
jest.unstable_mockModule('js-yaml', () => mockYaml);

// Setup default mocks before importing (for action.yml reading during module load)
setupDefaultMocks();

// Import the main module and helper functions after mocking
const {
  default: run,
  parseRepositories,
  filterRepositoriesByCustomProperty,
  parseConfigWithRules,
  updateRepositorySettings,
  syncDependabotYml,
  syncGitignore,
  syncRepositoryRuleset,
  syncRepositoryRulesets,
  parseRulesetsFileValue,
  stripRulesetReadonlyFields,
  syncPullRequestTemplate,
  syncWorkflowFiles,
  syncAutolinks,
  syncLabels,
  syncActionsShaPinning,
  syncWorkflowPermissions,
  syncEnvironments,
  parseEnvironmentsConfig,
  normalizeExistingEnvironment,
  normalizeDesiredEnvironment,
  environmentsEqual,
  syncCopilotInstructions,
  syncCodeowners,
  syncPackageJson,
  closeStaleActionPrs,
  escapeHtmlAttribute,
  formatPrLink,
  resetKnownRepoConfigKeysCache,
  replaceTemplateVariables,
  resolveFilePath,
  parseMultiValueInput,
  applyBasePathToRepoConfig,
  parseFileSyncConfig,
  syncFileSyncGroup,
  configureApiVersion,
  LATEST_API_VERSION,
  FALLBACK_API_VERSION
} = await import('../src/index.js');

describe('Bulk GitHub Repository Settings Action', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Reset the known repo config keys cache for test isolation
    resetKnownRepoConfigKeysCache();

    // Re-setup default mocks after clearing (needed for action.yml reading)
    setupDefaultMocks();

    // Reset Octokit mock and set default repos.get response for test isolation
    mockOctokit.rest.repos.get.mockResolvedValue({
      data: {
        archived: false,
        permissions: { admin: true, push: true, pull: true },
        allow_squash_merge: false,
        allow_merge_commit: true,
        allow_rebase_merge: true,
        delete_branch_on_merge: false,
        allow_auto_merge: false,
        allow_update_branch: false,
        has_wiki: true
      }
    });
    mockOctokit.rest.repos.update.mockClear();
    mockOctokit.rest.repos.listForAuthenticatedUser.mockReset();
    mockOctokit.rest.repos.listForUser.mockReset();
    mockOctokit.rest.repos.listForOrg.mockReset();
    mockOctokit.rest.repos.replaceAllTopics.mockClear();
    mockOctokit.rest.repos.getContent.mockClear();
    mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
    mockOctokit.rest.repos.getRepoRulesets.mockClear();
    mockOctokit.rest.repos.getRepoRuleset.mockClear();
    mockOctokit.rest.repos.createRepoRuleset.mockClear();
    mockOctokit.paginate.mockClear();
    mockOctokit.rest.repos.updateRepoRuleset.mockClear();
    mockOctokit.rest.repos.listAutolinks.mockClear();
    mockOctokit.rest.repos.createAutolink.mockClear();
    mockOctokit.rest.repos.deleteAutolink.mockClear();
    mockOctokit.rest.apps.listReposAccessibleToInstallation.mockReset();
    mockOctokit.rest.codeScanning.updateDefaultSetup.mockClear();
    mockOctokit.rest.codeScanning.getDefaultSetup.mockReset();
    const error404 = new Error('Not found');
    error404.status = 404;
    mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(error404);
    mockOctokit.rest.orgs.get.mockReset();
    mockOctokit.rest.git.getRef.mockClear();
    mockOctokit.rest.git.createRef.mockClear();
    mockOctokit.rest.git.updateRef.mockClear();
    mockOctokit.rest.pulls.list.mockClear();
    mockOctokit.rest.pulls.create.mockClear();
    mockOctokit.rest.pulls.update.mockClear();
    mockOctokit.request.mockClear();

    // Set default inputs
    mockCore.getInput.mockImplementation(name => {
      const inputs = {
        'github-token': 'test-token',
        'github-api-url': '',
        repositories: '',
        'repositories-file': '',
        owner: '',
        'allow-squash-merge': '',
        'allow-merge-commit': '',
        'allow-rebase-merge': '',
        'allow-auto-merge': '',
        'delete-branch-on-merge': '',
        'allow-update-branch': '',
        'code-scanning': '',
        'immutable-releases': '',
        'private-vulnerability-reporting': '',
        topics: '',
        'dependabot-yml': '',
        'dependabot-pr-title': '',
        'rulesets-file': '',
        'dry-run': ''
      };
      return inputs[name] || '';
    });
  });

  describe('repository Actions policy sync', () => {
    const route = '/repos/{owner}/{repo}/actions/policies';
    const policyRoute = `${route}/{policy_id}`;
    const target = { owner: 'owner', repo: 'repo1' };
    const settingsPath = 'actions.json';
    const policy = {
      name: 'PR metadata events',
      enforcement: 'active',
      conditions: { workflow_path: { include: ['.github/workflows/pr-metadata.yml'], exclude: [] } },
      rules: [
        { type: 'restrict_action_events', parameters: { allowed_events: ['pull_request_target', 'push'] } },
        { type: 'restrict_actions_actors', parameters: { allowed_actors: [{ id: 123, type: 'Team' }] } }
      ]
    };
    const existing = { ...policy, id: 17, source_type: 'Repository' };
    const otherPolicy = { name: 'CI lockfile', enforcement: 'active', rules: [{ type: 'require_lockfile' }] };

    beforeEach(() => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-settings-file': settingsPath
        };
        return inputs[name] || '';
      });
      setMockFileContent(JSON.stringify({ policies: [policy] }), settingsPath);
      mockOctokit.paginate.mockReset().mockResolvedValue([]);
      mockOctokit.request.mockReset().mockResolvedValue({});
    });

    test('creates policies across repositories without writing to inherited or unmanaged policies', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'actions-settings-file': settingsPath
        };
        return inputs[name] || '';
      });
      mockOctokit.paginate.mockResolvedValue([
        { id: 23, name: policy.name, source_type: 'Organization' },
        { id: 42, name: 'Unmanaged', source_type: 'Repository' }
      ]);

      await run();

      expect(mockOctokit.paginate).toHaveBeenCalledWith(`GET ${route}`, {
        ...target,
        has_parents: false,
        per_page: 100
      });
      expect(mockOctokit.request.mock.calls).toEqual([
        [`POST ${route}`, { ...target, ...policy }],
        [`POST ${route}`, { ...target, repo: 'repo2', ...policy }]
      ]);
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '2');
    });

    test('updates a changed repository policy and skips a subsequent sync when only event order differs', async () => {
      mockOctokit.paginate.mockResolvedValue([existing]);
      mockOctokit.request
        .mockResolvedValueOnce({
          data: {
            ...existing,
            rules: [{ type: 'restrict_action_events', parameters: { allowed_events: ['push'] } }]
          }
        })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          data: {
            ...existing,
            rules: [
              { type: 'restrict_action_events', parameters: { allowed_events: ['push', 'pull_request_target'] } },
              policy.rules[1]
            ]
          }
        });

      await run();
      expect(mockOctokit.request).toHaveBeenCalledWith(`PUT ${policyRoute}`, { ...target, policy_id: 17, ...policy });
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');

      mockOctokit.request.mockClear();
      mockCore.setOutput.mockClear();
      await run();
      expect(mockOctokit.request.mock.calls).toEqual([[`GET ${policyRoute}`, { ...target, policy_id: 17 }]]);
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
    });

    test('preserves existing workflow targeting when it is omitted from a policy update', async () => {
      setMockFileContent(JSON.stringify({ policies: [{ name: policy.name, enforcement: 'disabled' }] }), settingsPath);
      mockOctokit.paginate.mockResolvedValue([existing]);
      mockOctokit.request.mockResolvedValueOnce({ data: existing });

      await run();

      expect(mockOctokit.request).toHaveBeenCalledWith(`PUT ${policyRoute}`, {
        ...target,
        policy_id: 17,
        name: policy.name,
        enforcement: 'disabled'
      });
    });

    test('previews policies from a selector settings file resolved against base-path', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = { 'github-token': 'test-token', 'repositories-file': 'settings.yml', 'dry-run': 'true' };
        return inputs[name] || '';
      });
      setMockFileContent('selector config', 'settings.yml');
      setMockYamlContent(
        {
          owner: 'owner',
          'base-path': 'config',
          rules: [{ selector: { repos: ['repo1'] }, settings: { 'actions-settings-file': 'actions.json' } }]
        },
        'selector config'
      );
      setMockFileContent(JSON.stringify({ policies: [policy, otherPolicy] }), 'config/actions.json');
      mockOctokit.paginate.mockResolvedValue([existing]);
      mockOctokit.request.mockResolvedValueOnce({ data: { ...existing, enforcement: 'disabled' } });

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([[`GET ${policyRoute}`, { ...target, policy_id: 17 }]]);
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      const [, output] = mockCore.setOutput.mock.calls.find(([name]) => name === 'results');
      expect(JSON.parse(output)[0].subResults).toEqual([
        { kind: 'actions-policy-sync', status: 'changed', message: 'Would update Actions policy "PR metadata events"' },
        { kind: 'actions-policy-sync', status: 'changed', message: 'Would create Actions policy "CI lockfile"' }
      ]);
    });

    test('skips writes when the Actions policies endpoint is not accessible', async () => {
      mockOctokit.paginate.mockRejectedValue(Object.assign(new Error('Not found'), { status: 404 }));

      await run();

      expect(mockOctokit.request).not.toHaveBeenCalled();
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('endpoint unavailable or inaccessible'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
    });

    test('rejects malformed workflow targeting before making any Actions API calls', async () => {
      setMockFileContent(
        JSON.stringify({ policies: [{ ...policy, conditions: { workflow_paths: {} } }] }),
        settingsPath
      );

      await run();

      expect(mockOctokit.paginate).not.toHaveBeenCalled();
      expect(mockOctokit.request).not.toHaveBeenCalled();
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Invalid Actions settings file for owner/repo1')
      );
    });

    test('rejects policy enforcement modes unsupported for repository policies', async () => {
      setMockFileContent(JSON.stringify({ policies: [{ ...policy, enforcement: 'evaluate' }] }), settingsPath);

      await run();

      expect(mockOctokit.paginate).not.toHaveBeenCalled();
      expect(mockOctokit.request).not.toHaveBeenCalled();
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Repository Actions policy enforcement must be "active" or "disabled"')
      );
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '1');
    });

    test('fails the repository without applying any settings or legacy inputs when the file is invalid', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-settings-file': settingsPath,
          'allow-squash-merge': 'false',
          'actions-sha-pinning-required': 'true',
          'actions-default-workflow-permissions': 'write'
        };
        return inputs[name] || '';
      });
      setMockFileContent('{ "permissions": { "enabled": true }', settingsPath);

      await run();

      expect(mockOctokit.rest.repos.get).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.update).not.toHaveBeenCalled();
      expect(mockOctokit.request).not.toHaveBeenCalled();
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '1');
      expect(mockCore.setFailed).toHaveBeenCalledWith('1 repository failed to update');
    });

    test('enables Actions only after the configured policies are applied', async () => {
      setMockFileContent(JSON.stringify({ permissions: { enabled: true }, policies: [otherPolicy] }), settingsPath);
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: false } }).mockResolvedValue({});

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([
        ['GET /repos/{owner}/{repo}/actions/permissions', target],
        [`POST ${route}`, { ...target, ...otherPolicy }],
        ['PUT /repos/{owner}/{repo}/actions/permissions', { ...target, enabled: true }]
      ]);
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
    });

    test('does not enable Actions when a configured policy cannot be applied', async () => {
      setMockFileContent(JSON.stringify({ permissions: { enabled: true }, policies: [otherPolicy] }), settingsPath);
      mockOctokit.request
        .mockResolvedValueOnce({ data: { enabled: false } })
        .mockRejectedValueOnce(Object.assign(new Error('Forbidden'), { status: 403 }));

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([
        ['GET /repos/{owner}/{repo}/actions/permissions', target],
        [`POST ${route}`, { ...target, ...otherPolicy }]
      ]);
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Did not enable Actions for owner/repo1'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '1');
    });

    test('reports a failure when Actions is enabled with selected actions but the allowlist cannot be applied', async () => {
      setMockFileContent(
        JSON.stringify({
          permissions: { enabled: true, allowed_actions: 'selected' },
          selected_actions: { github_owned_allowed: true }
        }),
        settingsPath
      );
      mockOctokit.request.mockImplementation(async request => {
        if (request === 'GET /repos/{owner}/{repo}/actions/permissions') return { data: { enabled: false } };
        if (request === 'GET /repos/{owner}/{repo}/actions/permissions/selected-actions') {
          throw Object.assign(new Error('Forbidden'), { status: 403 });
        }
        return {};
      });

      await run();

      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/actions/permissions', {
        ...target,
        enabled: true,
        allowed_actions: 'selected'
      });
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Actions was enabled for owner/repo1, but other configured Actions settings')
      );
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '1');
    });

    test('does not enable Actions when the selected-actions allowlist is skipped', async () => {
      setMockFileContent(
        JSON.stringify({ permissions: { enabled: true }, selected_actions: { github_owned_allowed: true } }),
        settingsPath
      );
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: false, allowed_actions: 'all' } });

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([['GET /repos/{owner}/{repo}/actions/permissions', target]]);
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Did not enable Actions for owner/repo1'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '1');
    });

    test('applies workflow permissions first and does not enable Actions when they fail', async () => {
      setMockFileContent(
        JSON.stringify({
          permissions: { enabled: true },
          workflow_permissions: { default_workflow_permissions: 'read' }
        }),
        settingsPath
      );
      mockOctokit.request.mockImplementation(async request => {
        if (request === 'GET /repos/{owner}/{repo}/actions/permissions/workflow') {
          return { data: { default_workflow_permissions: 'write' } };
        }
        if (request === 'PUT /repos/{owner}/{repo}/actions/permissions/workflow') {
          throw Object.assign(new Error('Forbidden'), { status: 403 });
        }
        if (request === 'GET /repos/{owner}/{repo}/actions/permissions') return { data: { enabled: false } };
        return {};
      });

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([
        ['GET /repos/{owner}/{repo}/actions/permissions/workflow', target],
        ['PUT /repos/{owner}/{repo}/actions/permissions/workflow', { ...target, default_workflow_permissions: 'read' }],
        ['GET /repos/{owner}/{repo}/actions/permissions', target]
      ]);
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Did not enable Actions for owner/repo1'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '1');
    });

    test('previews the allowlist without reading it when a dry run switches to selected actions', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-settings-file': settingsPath,
          'dry-run': 'true'
        };
        return inputs[name] || '';
      });
      setMockFileContent(
        JSON.stringify({
          permissions: { enabled: true, allowed_actions: 'selected' },
          selected_actions: { github_owned_allowed: true, patterns_allowed: ['actions/*'] }
        }),
        settingsPath
      );
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: true, allowed_actions: 'all' } });

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([['GET /repos/{owner}/{repo}/actions/permissions', target]]);
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      const [, output] = mockCore.setOutput.mock.calls.find(([name]) => name === 'results');
      expect(JSON.parse(output)[0].subResults).toEqual([
        {
          kind: 'actions-settings-sync',
          status: 'changed',
          message: 'Would update Actions permissions (allowed_actions)'
        },
        {
          kind: 'actions-settings-sync',
          status: 'changed',
          message: 'Would update Actions selected actions (github_owned_allowed, patterns_allowed)'
        }
      ]);
    });

    test('accepts the enterprise access level for workflows outside the repository', async () => {
      setMockFileContent(JSON.stringify({ access: { access_level: 'enterprise' } }), settingsPath);
      mockOctokit.request.mockResolvedValueOnce({ data: { access_level: 'none' } }).mockResolvedValue({});

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([
        ['GET /repos/{owner}/{repo}/actions/permissions/access', target],
        ['PUT /repos/{owner}/{repo}/actions/permissions/access', { ...target, access_level: 'enterprise' }]
      ]);
    });

    test('does not retry a denied policy write and continues syncing other configured policies', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-settings-file': settingsPath
        };
        return inputs[name] || '';
      });
      setMockFileContent(JSON.stringify({ policies: [policy, otherPolicy] }), settingsPath);
      mockOctokit.request.mockRejectedValueOnce(Object.assign(new Error('Forbidden'), { status: 403 }));

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([
        [`POST ${route}`, { ...target, ...policy }],
        [`POST ${route}`, { ...target, ...otherPolicy }]
      ]);
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Forbidden'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
    });

    test('syncs all API-backed repository Actions settings from the same file', async () => {
      const desired = {
        permissions: { enabled: false, allowed_actions: 'selected', sha_pinning_required: true },
        selected_actions: { github_owned_allowed: true, verified_allowed: true, patterns_allowed: ['actions/*'] },
        access: { access_level: 'organization' },
        artifact_and_log_retention: { days: 30 },
        fork_pr_contributor_approval: { approval_policy: 'all_external_contributors' },
        fork_pr_workflows_private_repos: {
          run_workflows_from_fork_pull_requests: true,
          send_write_tokens_to_workflows: false,
          send_secrets_and_variables: false,
          require_approval_for_fork_pr_workflows: true
        },
        workflow_permissions: {
          default_workflow_permissions: 'write',
          can_approve_pull_request_reviews: true
        }
      };
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-settings-file': settingsPath,
          'actions-sha-pinning-required': 'false',
          'actions-default-workflow-permissions': 'read',
          'actions-can-approve-pull-request-reviews': 'false'
        };
        return inputs[name] || '';
      });
      setMockFileContent(JSON.stringify(desired), settingsPath);
      const currentByRoute = {
        'GET /repos/{owner}/{repo}/actions/permissions': {
          enabled: true,
          allowed_actions: 'all',
          sha_pinning_required: false
        },
        'GET /repos/{owner}/{repo}/actions/permissions/selected-actions': {
          github_owned_allowed: false,
          verified_allowed: false,
          patterns_allowed: []
        },
        'GET /repos/{owner}/{repo}/actions/permissions/access': { access_level: 'user' },
        'GET /repos/{owner}/{repo}/actions/permissions/artifact-and-log-retention': { days: 90 },
        'GET /repos/{owner}/{repo}/actions/permissions/fork-pr-contributor-approval': {
          approval_policy: 'first_time_contributors'
        },
        'GET /repos/{owner}/{repo}/actions/permissions/fork-pr-workflows-private-repos': {
          run_workflows_from_fork_pull_requests: false,
          send_write_tokens_to_workflows: false,
          send_secrets_and_variables: false,
          require_approval_for_fork_pr_workflows: false
        },
        'GET /repos/{owner}/{repo}/actions/permissions/workflow': {
          default_workflow_permissions: 'read',
          can_approve_pull_request_reviews: false
        }
      };
      mockOctokit.request.mockImplementation(async request => {
        if (request.startsWith('GET ')) return { data: currentByRoute[request] ?? {} };
        return { data: {} };
      });

      await run();

      expect(mockOctokit.request.mock.calls.filter(([request]) => request.startsWith('PUT '))).toEqual([
        [
          'PUT /repos/{owner}/{repo}/actions/permissions/workflow',
          { ...target, default_workflow_permissions: 'write', can_approve_pull_request_reviews: true }
        ],
        [
          'PUT /repos/{owner}/{repo}/actions/permissions',
          { ...target, enabled: false, allowed_actions: 'selected', sha_pinning_required: true }
        ],
        [
          'PUT /repos/{owner}/{repo}/actions/permissions/selected-actions',
          { ...target, github_owned_allowed: true, verified_allowed: true, patterns_allowed: ['actions/*'] }
        ],
        ['PUT /repos/{owner}/{repo}/actions/permissions/access', { ...target, access_level: 'organization' }],
        ['PUT /repos/{owner}/{repo}/actions/permissions/artifact-and-log-retention', { ...target, days: 30 }],
        [
          'PUT /repos/{owner}/{repo}/actions/permissions/fork-pr-contributor-approval',
          { ...target, approval_policy: 'all_external_contributors' }
        ],
        [
          'PUT /repos/{owner}/{repo}/actions/permissions/fork-pr-workflows-private-repos',
          { ...target, ...desired.fork_pr_workflows_private_repos }
        ]
      ]);
    });

    test('does not write repository Actions settings in dry-run mode', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-settings-file': settingsPath,
          'dry-run': 'true'
        };
        return inputs[name] || '';
      });
      setMockFileContent(JSON.stringify({ permissions: { enabled: false } }), settingsPath);
      mockOctokit.request.mockResolvedValue({ data: { enabled: true } });

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([['GET /repos/{owner}/{repo}/actions/permissions', target]]);
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
    });

    test('surfaces API restrictions without retrying denied settings writes', async () => {
      setMockFileContent(JSON.stringify({ permissions: { enabled: false } }), settingsPath);
      mockOctokit.request
        .mockResolvedValueOnce({ data: { enabled: true } })
        .mockRejectedValueOnce(Object.assign(new Error('Resource not accessible by integration'), { status: 403 }));

      await run();

      expect(mockOctokit.request.mock.calls).toEqual([
        ['GET /repos/{owner}/{repo}/actions/permissions', target],
        ['PUT /repos/{owner}/{repo}/actions/permissions', { ...target, enabled: false }]
      ]);
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Could not sync Actions permissions for owner/repo1')
      );
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
    });
  });

  describe('escapeHtmlAttribute', () => {
    test('should escape ampersands', () => {
      expect(escapeHtmlAttribute('a&b')).toBe('a&amp;b');
    });

    test('should escape double quotes', () => {
      expect(escapeHtmlAttribute('a"b')).toBe('a&quot;b');
    });

    test('should escape single quotes', () => {
      expect(escapeHtmlAttribute(`a'b`)).toBe('a&#39;b');
    });

    test('should escape angle brackets', () => {
      expect(escapeHtmlAttribute('a<b>c')).toBe('a&lt;b&gt;c');
    });

    test('should handle strings with no special characters', () => {
      expect(escapeHtmlAttribute('https://github.com/owner/repo/pull/1')).toBe('https://github.com/owner/repo/pull/1');
    });
  });

  describe('formatPrLink', () => {
    test('should return clickable HTML link for valid URL', () => {
      expect(formatPrLink(42, 'https://github.com/owner/repo/pull/42')).toBe(
        '<a href="https://github.com/owner/repo/pull/42">PR #42</a>'
      );
    });

    test('should return plain text when prUrl is undefined', () => {
      expect(formatPrLink(42, undefined)).toBe('PR #42');
    });

    test('should return plain text when prUrl is empty string', () => {
      expect(formatPrLink(42, '')).toBe('PR #42');
    });

    test('should reject javascript: protocol URLs', () => {
      const result = formatPrLink(42, 'javascript:alert(1)');
      expect(result).toBe('PR #42');
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('unsupported protocol'));
    });

    test('should reject data: protocol URLs', () => {
      const result = formatPrLink(42, 'data:text/html,<script>alert(1)</script>');
      expect(result).toBe('PR #42');
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('unsupported protocol'));
    });

    test('should fall back to plain text for malformed URLs', () => {
      const result = formatPrLink(42, 'not a url at all');
      expect(result).toBe('PR #42');
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('invalid PR URL'));
    });

    test('should escape special HTML characters in URL', () => {
      const result = formatPrLink(42, 'https://example.com/pull/42?a=1&b=2');
      expect(result).toBe('<a href="https://example.com/pull/42?a=1&amp;b=2">PR #42</a>');
    });
  });

  describe('parseRepositories', () => {
    test('should parse comma-separated repository list', async () => {
      const result = await parseRepositories('owner/repo1,owner/repo2', '', '', mockOctokit);
      expect(result).toEqual([{ repo: 'owner/repo1' }, { repo: 'owner/repo2' }]);
    });

    test('should parse repository list from YAML with repos array', async () => {
      setMockFileContent('repos:\n  - repo: owner/repo1\n  - repo: owner/repo2');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1' }, { repo: 'owner/repo2' }]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([{ repo: 'owner/repo1' }, { repo: 'owner/repo2' }]);
    });

    test('should parse repository list with settings overrides', async () => {
      setMockFileContent('repos:\n  - repo: owner/repo1\n    allow-squash-merge: false\n  - repo: owner/repo2');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'allow-squash-merge': false }, { repo: 'owner/repo2' }]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([{ repo: 'owner/repo1', 'allow-squash-merge': false }, { repo: 'owner/repo2' }]);
    });

    test('should handle mixed string and object format in repos array', async () => {
      setMockFileContent('repos:\n  - owner/repo1\n  - repo: owner/repo2');
      setMockYamlContent({
        repos: ['owner/repo1', { repo: 'owner/repo2' }]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([{ repo: 'owner/repo1' }, { repo: 'owner/repo2' }]);
    });

    test('should warn about unknown configuration keys in repo config', async () => {
      setMockFileContent('repos:\n  - repo: owner/repo1\n    unknown-setting: true');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'unknown-setting': true, gitignor: 'path/to/file' }]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([{ repo: 'owner/repo1', 'unknown-setting': true, gitignor: 'path/to/file' }]);
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Unknown configuration key "unknown-setting"')
      );
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Unknown configuration key "gitignor"'));
    });

    test('should not warn about known configuration keys in repo config', async () => {
      setMockFileContent('repos:\n  - repo: owner/repo1\n    allow-squash-merge: false');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'allow-squash-merge': false, gitignore: 'path/to/file' }]
      });

      mockCore.warning.mockClear();
      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([{ repo: 'owner/repo1', 'allow-squash-merge': false, gitignore: 'path/to/file' }]);
      // Should not have any warnings about unknown keys
      expect(mockCore.warning).not.toHaveBeenCalledWith(expect.stringContaining('Unknown configuration key'));
    });

    test('should not warn about codeowners-vars configuration key', async () => {
      setMockFileContent(
        'repos:\n  - repo: owner/repo1\n    codeowners: ./template\n    codeowners-vars:\n      team: "@org/team"'
      );
      setMockYamlContent({
        repos: [
          {
            repo: 'owner/repo1',
            codeowners: './template',
            'codeowners-vars': { team: '@org/team' }
          }
        ]
      });

      mockCore.warning.mockClear();
      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          codeowners: './template',
          'codeowners-vars': { team: '@org/team' }
        }
      ]);
      // codeowners-vars is a YAML-only config, should not warn
      expect(mockCore.warning).not.toHaveBeenCalledWith(expect.stringContaining('Unknown configuration key'));
      expect(mockCore.warning).not.toHaveBeenCalledWith(expect.stringContaining('codeowners-vars'));
    });

    test('should reject YAML file without repos or rules array', async () => {
      setMockFileContent('repositories:\n  - owner/repo1');
      setMockYamlContent({
        repositories: ['owner/repo1']
      });

      await expect(parseRepositories('', 'repos.yml', '', mockOctokit)).rejects.toThrow(
        'YAML file must contain a "rules" array or "repos" array'
      );
    });

    test('should fetch all repositories for owner', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.listForAuthenticatedUser.mockResolvedValueOnce({
        data: [
          { full_name: 'owner/repo1', owner: { login: 'owner' }, private: true },
          { full_name: 'owner/repo2', owner: { login: 'owner' } }
        ]
      });

      const result = await parseRepositories('all', '', 'owner', mockOctokit);
      expect(result).toEqual([{ repo: 'owner/repo1' }, { repo: 'owner/repo2' }]);
      expect(mockOctokit.rest.repos.listForAuthenticatedUser).toHaveBeenCalledWith({
        visibility: 'all',
        per_page: 100,
        page: 1
      });
      expect(mockOctokit.rest.repos.listForUser).not.toHaveBeenCalled();
    });

    test('should only include repositories owned by the user when fetching all repositories for owner', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.listForAuthenticatedUser.mockResolvedValueOnce({
        data: [
          { full_name: 'owner/repo1', owner: { login: 'owner' }, private: true },
          { full_name: 'other/repo2', owner: { login: 'other' } },
          { full_name: 'OWNER/repo3', owner: { login: 'OWNER' } }
        ]
      });

      const result = await parseRepositories('all', '', 'owner', mockOctokit);
      expect(result).toEqual([{ repo: 'owner/repo1' }, { repo: 'OWNER/repo3' }]);
    });

    test('should paginate authenticated user repositories', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      const firstPage = Array.from({ length: 100 }, (_, index) => ({
        full_name: `owner/repo${index + 1}`,
        owner: { login: 'owner' },
        private: true
      }));
      mockOctokit.rest.repos.listForAuthenticatedUser.mockResolvedValueOnce({ data: firstPage }).mockResolvedValueOnce({
        data: [{ full_name: 'owner/repo101', owner: { login: 'owner' }, private: true }]
      });

      const result = await parseRepositories('all', '', 'owner', mockOctokit);

      expect(result).toHaveLength(101);
      expect(result.at(-1)).toEqual({ repo: 'owner/repo101' });
      expect(mockOctokit.rest.repos.listForAuthenticatedUser).toHaveBeenNthCalledWith(2, {
        visibility: 'all',
        per_page: 100,
        page: 2
      });
    });

    test('should not switch to installation repositories after authenticated user pagination starts', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      const firstPage = Array.from({ length: 100 }, (_, index) => ({
        full_name: `owner/repo${index + 1}`,
        owner: { login: 'owner' },
        private: true
      }));
      mockOctokit.rest.repos.listForAuthenticatedUser
        .mockResolvedValueOnce({ data: firstPage })
        .mockRejectedValueOnce({ status: 403, message: 'Secondary rate limit' });

      await expect(parseRepositories('all', '', 'owner', mockOctokit)).rejects.toThrow(
        'Failed to fetch repositories for owner: Secondary rate limit'
      );
      expect(mockOctokit.rest.apps.listReposAccessibleToInstallation).not.toHaveBeenCalled();
    });

    test.each([
      [
        'primary rate limit',
        {
          status: 403,
          message: 'API rate limit exceeded',
          response: { headers: { 'x-ratelimit-remaining': '0' } }
        }
      ],
      [
        'secondary rate limit',
        {
          status: 403,
          message: 'You have exceeded a secondary rate limit',
          response: { headers: { 'retry-after': '60' } }
        }
      ]
    ])('should not use the installation endpoint for a first-page %s', async (_name, error) => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.listForAuthenticatedUser.mockRejectedValue(error);

      await expect(parseRepositories('all', '', 'owner', mockOctokit)).rejects.toThrow(
        `Failed to fetch repositories for owner: ${error.message}`
      );
      expect(mockOctokit.rest.apps.listReposAccessibleToInstallation).not.toHaveBeenCalled();
    });

    test('should fetch private user repositories with a GitHub App installation token', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.listForAuthenticatedUser.mockRejectedValue({
        status: 403,
        message: 'Resource not accessible by integration'
      });
      mockOctokit.rest.apps.listReposAccessibleToInstallation.mockResolvedValueOnce({
        data: {
          repositories: [
            { full_name: 'owner/private-repo', owner: { login: 'owner' }, private: true },
            { full_name: 'other/shared-repo', owner: { login: 'other' }, private: true }
          ]
        }
      });

      const result = await parseRepositories('all', '', 'owner', mockOctokit);

      expect(result).toEqual([{ repo: 'owner/private-repo' }]);
      expect(mockOctokit.rest.apps.listReposAccessibleToInstallation).toHaveBeenCalledWith({
        per_page: 100,
        page: 1
      });
    });

    test('should paginate repositories accessible to a GitHub App installation', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.listForAuthenticatedUser.mockRejectedValue({
        status: 403,
        message: 'Resource not accessible by integration'
      });
      const firstPage = Array.from({ length: 100 }, (_, index) => ({
        full_name: `owner/private-repo${index + 1}`,
        owner: { login: 'owner' },
        private: true
      }));
      mockOctokit.rest.apps.listReposAccessibleToInstallation
        .mockResolvedValueOnce({ data: { repositories: firstPage } })
        .mockResolvedValueOnce({
          data: {
            repositories: [{ full_name: 'owner/private-repo101', owner: { login: 'owner' }, private: true }]
          }
        });

      const result = await parseRepositories('all', '', 'owner', mockOctokit);

      expect(result).toHaveLength(101);
      expect(result.at(-1)).toEqual({ repo: 'owner/private-repo101' });
      expect(mockOctokit.rest.apps.listReposAccessibleToInstallation).toHaveBeenNthCalledWith(2, {
        per_page: 100,
        page: 2
      });
      expect(mockOctokit.rest.repos.listForAuthenticatedUser).toHaveBeenCalledTimes(1);
    });

    test('should preserve both errors when the installation repository fallback fails', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.listForAuthenticatedUser.mockRejectedValue({
        status: 403,
        message: 'Resource not accessible by integration'
      });
      mockOctokit.rest.apps.listReposAccessibleToInstallation.mockRejectedValue({
        status: 403,
        message: 'Installation token lacks repository access'
      });

      await expect(parseRepositories('all', '', 'owner', mockOctokit)).rejects.toThrow(
        'Failed to fetch repositories for owner: Authenticated user repository listing failed ' +
          '(Resource not accessible by integration); GitHub App installation repository listing also failed ' +
          '(Installation token lacks repository access)'
      );
    });

    test('should not use the installation endpoint for non-forbidden authenticated user errors', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.listForAuthenticatedUser.mockRejectedValue({
        status: 500,
        message: 'Server error'
      });

      await expect(parseRepositories('all', '', 'owner', mockOctokit)).rejects.toThrow(
        'Failed to fetch repositories for owner: Server error'
      );
      expect(mockOctokit.rest.apps.listReposAccessibleToInstallation).not.toHaveBeenCalled();
    });

    test('should surface organization lookup failures other than not found', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 403, message: 'Forbidden' });

      await expect(parseRepositories('all', '', 'owner', mockOctokit)).rejects.toThrow(
        'Failed to fetch repositories for owner: Forbidden'
      );
      expect(mockOctokit.rest.repos.listForAuthenticatedUser).not.toHaveBeenCalled();
    });

    test('should fetch all repositories for organization', async () => {
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });
      mockOctokit.rest.repos.listForOrg.mockResolvedValueOnce({
        data: [{ full_name: 'my-org/repo1' }, { full_name: 'my-org/repo2' }]
      });
      mockOctokit.rest.repos.listForOrg.mockResolvedValueOnce({
        data: []
      });

      const result = await parseRepositories('all', '', 'my-org', mockOctokit);
      expect(result).toEqual([{ repo: 'my-org/repo1' }, { repo: 'my-org/repo2' }]);
      expect(mockOctokit.rest.repos.listForOrg).toHaveBeenCalled();
    });

    test('should throw error when using "all" without owner', async () => {
      await expect(parseRepositories('all', '', '', mockOctokit)).rejects.toThrow(
        'Owner must be specified when using "all" for repositories'
      );
    });

    test('should throw error when no repositories specified', async () => {
      await expect(parseRepositories('', '', '', mockOctokit)).rejects.toThrow('No repositories specified');
    });

    test('should filter repositories by custom property', async () => {
      // Mock organization check
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });

      // Mock org-level properties API (efficient single call)
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_id: 1,
            repository_name: 'repo1',
            repository_full_name: 'my-org/repo1',
            properties: [{ property_name: 'environment', value: 'production' }]
          },
          {
            repository_id: 2,
            repository_name: 'repo2',
            repository_full_name: 'my-org/repo2',
            properties: [{ property_name: 'environment', value: 'staging' }]
          },
          {
            repository_id: 3,
            repository_name: 'repo3',
            repository_full_name: 'my-org/repo3',
            properties: [{ property_name: 'environment', value: 'production' }]
          }
        ]
      });

      const result = await parseRepositories('', '', 'my-org', mockOctokit, 'environment', 'production');

      expect(result).toEqual([{ repo: 'my-org/repo1' }, { repo: 'my-org/repo3' }]);
      expect(mockOctokit.request).toHaveBeenCalledWith('GET /orgs/{org}/properties/values', {
        org: 'my-org',
        per_page: 100,
        page: 1
      });
    });

    test('should filter repositories by multiple custom property values', async () => {
      // Mock organization check
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });

      // Mock org-level properties API
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_id: 1,
            repository_name: 'repo1',
            repository_full_name: 'my-org/repo1',
            properties: [{ property_name: 'environment', value: 'production' }]
          },
          {
            repository_id: 2,
            repository_name: 'repo2',
            repository_full_name: 'my-org/repo2',
            properties: [{ property_name: 'environment', value: 'staging' }]
          },
          {
            repository_id: 3,
            repository_name: 'repo3',
            repository_full_name: 'my-org/repo3',
            properties: [{ property_name: 'environment', value: 'development' }]
          }
        ]
      });

      const result = await parseRepositories('', '', 'my-org', mockOctokit, 'environment', 'production,staging');

      expect(result).toEqual([{ repo: 'my-org/repo1' }, { repo: 'my-org/repo2' }]);
    });

    test('should throw error when custom-property-name provided without custom-property-value', async () => {
      await expect(parseRepositories('', '', 'my-org', mockOctokit, 'environment', '')).rejects.toThrow(
        'custom-property-value must be specified when custom-property-name is provided'
      );
    });

    test('should throw error when custom-property-value provided without custom-property-name', async () => {
      await expect(parseRepositories('', '', 'my-org', mockOctokit, '', 'production')).rejects.toThrow(
        'custom-property-name must be specified when custom-property-value is provided'
      );
    });

    test('should throw error when custom-property-value contains only empty values', async () => {
      await expect(parseRepositories('', '', 'my-org', mockOctokit, 'environment', ' , , ')).rejects.toThrow(
        'custom-property-value must contain at least one non-empty value after trimming'
      );
    });

    test('should resolve file paths with base-path in repos array', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': './settings-sync/repos/',
        repos: [
          {
            repo: 'owner/repo1',
            'dependabot-yml': 'dependabot/npm-actions.yml',
            'rulesets-file': 'rulesets/branch-protection.json'
          },
          { repo: 'owner/repo2' }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          'dependabot-yml': 'settings-sync/repos/dependabot/npm-actions.yml',
          'rulesets-file': 'settings-sync/repos/rulesets/branch-protection.json'
        },
        { repo: 'owner/repo2' }
      ]);
    });

    test('should not modify absolute paths when base-path is set', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': './settings-sync/',
        repos: [
          {
            repo: 'owner/repo1',
            'dependabot-yml': '/absolute/path/dependabot.yml',
            gitignore: 'relative/gitignore'
          }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          'dependabot-yml': '/absolute/path/dependabot.yml',
          gitignore: 'settings-sync/relative/gitignore'
        }
      ]);
    });

    test('should not modify paths when base-path is not set', async () => {
      setMockFileContent('repos...');
      setMockYamlContent({
        repos: [
          {
            repo: 'owner/repo1',
            'dependabot-yml': 'dependabot/npm-actions.yml'
          }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          'dependabot-yml': 'dependabot/npm-actions.yml'
        }
      ]);
    });

    test('should resolve base-path with comma-separated rulesets-file', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': './config/',
        repos: [
          {
            repo: 'owner/repo1',
            'rulesets-file': 'rulesets/a.json, rulesets/b.json'
          }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          'rulesets-file': 'config/rulesets/a.json,config/rulesets/b.json'
        }
      ]);
    });

    test('should resolve base-path with newline-separated rulesets-file', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': './config/',
        repos: [
          {
            repo: 'owner/repo1',
            'rulesets-file': 'rulesets/a.json\nrulesets/b.json'
          }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          'rulesets-file': 'config/rulesets/a.json,config/rulesets/b.json'
        }
      ]);
    });

    test('should resolve base-path with array-format workflow-files', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': './config/',
        repos: [
          {
            repo: 'owner/repo1',
            'workflow-files': ['workflows/ci.yml', 'workflows/release.yml']
          }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          'workflow-files': ['config/workflows/ci.yml', 'config/workflows/release.yml']
        }
      ]);
    });

    test('should resolve base-path with newline-separated workflow-files', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': './config/',
        repos: [
          {
            repo: 'owner/repo1',
            'workflow-files': 'workflows/ci.yml\nworkflows/release.yml'
          }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          'workflow-files': 'config/workflows/ci.yml,config/workflows/release.yml'
        }
      ]);
    });

    test('should resolve base-path with all file-path fields', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': './base/',
        repos: [
          {
            repo: 'owner/repo1',
            'rulesets-file': 'rulesets/r.json',
            'dependabot-yml': 'dependabot.yml',
            gitignore: 'gitignore-template',
            'workflow-files': 'wf/ci.yml',
            'copilot-instructions-md': 'copilot/instructions.md',
            codeowners: 'CODEOWNERS',
            'package-json-file': 'package.json',
            'pull-request-template': 'pr-template.md',
            'autolinks-file': 'autolinks.json'
          }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result).toEqual([
        {
          repo: 'owner/repo1',
          'rulesets-file': 'base/rulesets/r.json',
          'dependabot-yml': 'base/dependabot.yml',
          gitignore: 'base/gitignore-template',
          'workflow-files': 'base/wf/ci.yml',
          'copilot-instructions-md': 'base/copilot/instructions.md',
          codeowners: 'base/CODEOWNERS',
          'package-json-file': 'base/package.json',
          'pull-request-template': 'base/pr-template.md',
          'autolinks-file': 'base/autolinks.json'
        }
      ]);
    });

    test('should reject non-string base-path', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': 123,
        repos: [{ repo: 'owner/repo1' }]
      });

      await expect(parseRepositories('', 'repos.yml', '', mockOctokit)).rejects.toThrow(`'base-path' must be a string`);
    });

    test('should resolve base-path with rules-based config', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': './config/',
        owner: 'my-org',
        rules: [
          {
            selector: { repos: ['my-org/repo1'] },
            settings: {
              'dependabot-yml': 'dependabot.yml',
              'rulesets-file': 'rulesets/ci.json'
            }
          }
        ]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result[0]['dependabot-yml']).toBe('config/dependabot.yml');
      expect(result[0]['rulesets-file']).toBe('config/rulesets/ci.json');
    });

    test('should treat whitespace-only base-path as no-op', async () => {
      setMockFileContent('base-path...');
      setMockYamlContent({
        'base-path': '   ',
        repos: [{ repo: 'owner/repo1', 'dependabot-yml': './dep.yml' }]
      });

      const result = await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(result[0]['dependabot-yml']).toBe('./dep.yml');
    });
  });

  describe('resolveFilePath', () => {
    test('should join base path with relative file path', () => {
      expect(resolveFilePath('./base/', 'file.txt')).toBe('base/file.txt');
    });

    test('should not modify absolute paths', () => {
      expect(resolveFilePath('./base/', '/absolute/file.txt')).toBe('/absolute/file.txt');
    });

    test('should return non-string values unchanged', () => {
      expect(resolveFilePath('./base/', null)).toBeNull();
      expect(resolveFilePath('./base/', undefined)).toBeUndefined();
      expect(resolveFilePath('./base/', '')).toBe('');
    });
  });

  describe('applyBasePathToRepoConfig', () => {
    test('should return config unchanged when basePath is empty', () => {
      const config = { repo: 'owner/repo1', gitignore: 'file.txt' };
      expect(applyBasePathToRepoConfig(config, '')).toEqual(config);
    });

    test('should not modify non-file-path keys', () => {
      const config = { repo: 'owner/repo1', 'allow-squash-merge': false };
      const result = applyBasePathToRepoConfig(config, './base/');
      expect(result).toEqual({ repo: 'owner/repo1', 'allow-squash-merge': false });
    });

    test('should resolve array values for rulesets-file', () => {
      const config = { repo: 'owner/repo1', 'rulesets-file': ['a.json', 'b.json'] };
      const result = applyBasePathToRepoConfig(config, './base/');
      expect(result['rulesets-file']).toEqual(['base/a.json', 'base/b.json']);
    });

    test('should resolve the Actions settings file path', () => {
      const config = { repo: 'owner/repo1', 'actions-settings-file': 'actions.json' };
      const result = applyBasePathToRepoConfig(config, './base/');
      expect(result['actions-settings-file']).toBe('base/actions.json');
    });

    test('should resolve file-sync sources but not destination paths', () => {
      const config = {
        repo: 'owner/repo1',
        'file-sync': [{ name: 'Renovate', source: 'templates/renovate.json', target: '.github/renovate.json' }]
      };
      const result = applyBasePathToRepoConfig(config, './base/');
      expect(result['file-sync'][0]).toEqual({
        name: 'Renovate',
        source: 'base/templates/renovate.json',
        target: '.github/renovate.json'
      });
    });
  });

  describe('file-sync', () => {
    test('validates mappings and normalizes a repository-root target', () => {
      expect(
        parseFileSyncConfig([
          { name: 'Shared files', source: './template', target: './.', ignore: ['local/**'] },
          { name: 'Managed files', source: './managed', target: 'managed/' }
        ])
      ).toEqual([
        {
          name: 'Shared files',
          source: './template',
          target: '',
          group: 'file-sync',
          delete: false,
          ignore: ['local/**']
        },
        {
          name: 'Managed files',
          source: './managed',
          target: 'managed',
          group: 'file-sync',
          delete: false,
          ignore: []
        }
      ]);
    });

    test('rejects invalid mappings before target repositories are changed', () => {
      expect(() => parseFileSyncConfig([{ source: './template', target: '.' }])).toThrow('requires a non-empty');
      expect(() => parseFileSyncConfig({ name: 'bad' })).toThrow('file-sync must be an array');
      expect(() =>
        parseFileSyncConfig([{ name: 'Shared files', source: './template', target: '.', delete: true }])
      ).toThrow(`requires 'allow-root-delete: true'`);
      expect(() =>
        parseFileSyncConfig([{ name: 'Shared files', source: './template', target: './.', delete: true }])
      ).toThrow(`requires 'allow-root-delete: true'`);
    });

    test('rejects groups that generate the same pull request branch', () => {
      expect(() =>
        parseFileSyncConfig([
          { name: 'First', source: './first', target: 'first', group: 'Foo Bar' },
          { name: 'Second', source: './second', target: 'second', group: 'foo-bar' }
        ])
      ).toThrow(`both generate branch 'file-sync-foo-bar'`);
    });

    test('uses a Git tree commit to update modes, delete unmanaged files, and retain ignored files', async () => {
      const mappings = parseFileSyncConfig([
        {
          name: 'Shared files',
          source: './template',
          target: '.',
          delete: true,
          'allow-root-delete': true,
          ignore: ['ignored.txt']
        }
      ]);
      const directory = { isDirectory: () => true, isFile: () => false, isSymbolicLink: () => false };
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100755 };
      mockFs.lstatSync.mockImplementation(filePath => (filePath === './template' ? directory : file));
      mockFs.readdirSync.mockReturnValue([
        { name: 'script', isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false }
      ]);
      mockFs.readFileSync.mockImplementation(filePath =>
        filePath === 'template/script' ? Buffer.from('#!/bin/sh\necho ok\n') : ''
      );
      mockOctokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef.mockImplementation(({ ref }) => {
        if (ref === 'heads/file-sync') {
          const error = new Error('Not found');
          error.status = 404;
          return Promise.reject(error);
        }
        return Promise.resolve({ data: { object: { sha: 'base-commit' } } });
      });
      mockOctokit.rest.git.getCommit.mockResolvedValue({ data: { tree: { sha: 'base-tree' } } });
      mockOctokit.rest.git.getTree.mockResolvedValue({
        data: {
          tree: [
            { path: 'script', type: 'blob', mode: '100644', sha: 'old-script' },
            { path: 'remove.txt', type: 'blob', mode: '100644', sha: 'remove' },
            { path: 'ignored.txt', type: 'blob', mode: '100644', sha: 'ignored' }
          ]
        }
      });
      mockOctokit.rest.git.createBlob.mockResolvedValue({ data: { sha: 'new-script' } });
      mockOctokit.rest.git.createTree.mockResolvedValue({ data: { sha: 'new-tree' } });
      mockOctokit.rest.git.createCommit.mockResolvedValue({ data: { sha: 'new-commit' } });
      mockOctokit.rest.pulls.create.mockResolvedValue({ data: { number: 12, html_url: 'https://example.test/pr/12' } });

      const result = await syncFileSyncGroup(mockOctokit, 'owner/repo', mappings, false, 'bot');

      expect(result).toMatchObject({ success: true, fileSync: 'created', prNumber: 12 });
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'chore: sync Shared files', head: 'file-sync' })
      );
      expect(mockOctokit.rest.git.createCommit).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'chore: sync Shared files' })
      );
      expect(mockOctokit.rest.git.createTree).toHaveBeenCalledWith(
        expect.objectContaining({
          tree: expect.arrayContaining([
            expect.objectContaining({ path: 'script', mode: '100755', sha: 'new-script' }),
            expect.objectContaining({ path: 'remove.txt', sha: null })
          ])
        })
      );
      expect(mockOctokit.rest.git.createTree.mock.calls[0][0].tree).not.toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'ignored.txt', sha: null })])
      );
    });

    test('keeps an existing sync PR open when only its branch has the desired files', async () => {
      const mappings = parseFileSyncConfig([
        { name: 'Renovate configuration', source: './renovate.json', target: 'renovate.json' }
      ]);
      const desiredContent = Buffer.from('{"extends": []}\n');
      const desiredSha = createHash('sha1')
        .update(`blob ${desiredContent.length}\0`)
        .update(desiredContent)
        .digest('hex');
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100644 };
      mockFs.lstatSync.mockReturnValue(file);
      mockFs.readFileSync.mockReturnValue(desiredContent);
      mockOctokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 19,
            html_url: 'https://example.test/pr/19',
            user: { login: 'bot' },
            base: { ref: 'main' }
          }
        ]
      });
      mockOctokit.rest.git.getRef.mockImplementation(({ ref }) =>
        Promise.resolve({ data: { object: { sha: ref === 'heads/main' ? 'default-commit' : 'pr-commit' } } })
      );
      mockOctokit.rest.git.getCommit.mockImplementation(({ commit_sha }) =>
        Promise.resolve({ data: { tree: { sha: commit_sha === 'default-commit' ? 'default-tree' : 'pr-tree' } } })
      );
      mockOctokit.rest.git.getTree.mockImplementation(({ tree_sha }) =>
        Promise.resolve({
          data: {
            tree:
              tree_sha === 'default-tree'
                ? []
                : [{ path: 'renovate.json', type: 'blob', mode: '100644', sha: desiredSha }]
          }
        })
      );

      const result = await syncFileSyncGroup(mockOctokit, 'owner/repo', mappings, false, 'bot');

      expect(result).toMatchObject({ success: true, fileSync: 'pr-up-to-date', prNumber: 19 });
      expect(mockOctokit.rest.git.getBlob).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.update).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createComment).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.deleteRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.createCommit).not.toHaveBeenCalled();
    });

    test('refuses to update an open pull request not owned by the authenticated account', async () => {
      const mappings = parseFileSyncConfig([
        { name: 'Renovate configuration', source: './renovate.json', target: 'renovate.json' }
      ]);
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100644 };
      mockFs.lstatSync.mockReturnValue(file);
      mockFs.readFileSync.mockReturnValue(Buffer.from('{"extends": []}\n'));
      mockOctokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 20,
            html_url: 'https://example.test/pr/20',
            user: { login: 'someone-else' },
            base: { ref: 'main' }
          }
        ]
      });

      const result = await syncFileSyncGroup(mockOctokit, 'owner/repo', mappings, false, 'bot');

      expect(result).toMatchObject({ success: false });
      expect(result.error).toContain(`Refusing to update branch 'file-sync'`);
      expect(mockOctokit.rest.git.updateRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.createCommit).not.toHaveBeenCalled();
    });

    test('refuses to update an open pull request when authenticated identity is unknown', async () => {
      const mappings = parseFileSyncConfig([
        { name: 'Renovate configuration', source: './renovate.json', target: 'renovate.json' }
      ]);
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100644 };
      mockFs.lstatSync.mockReturnValue(file);
      mockFs.readFileSync.mockReturnValue(Buffer.from('{"extends": []}\n'));
      mockOctokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 22,
            html_url: 'https://example.test/pr/22',
            user: { login: 'bot' },
            base: { ref: 'main' }
          }
        ]
      });

      const result = await syncFileSyncGroup(mockOctokit, 'owner/repo', mappings, false, '');

      expect(result).toMatchObject({ success: false });
      expect(result.error).toContain(`Cannot verify ownership of existing PR #22`);
      expect(mockOctokit.rest.git.updateRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.createCommit).not.toHaveBeenCalled();
    });

    test('refuses to update an owned pull request targeting a non-default branch', async () => {
      const mappings = parseFileSyncConfig([
        { name: 'Renovate configuration', source: './renovate.json', target: 'renovate.json' }
      ]);
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100644 };
      mockFs.lstatSync.mockReturnValue(file);
      mockFs.readFileSync.mockReturnValue(Buffer.from('{"extends": []}\n'));
      mockOctokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 21,
            html_url: 'https://example.test/pr/21',
            user: { login: 'bot' },
            base: { ref: 'release' }
          }
        ]
      });

      const result = await syncFileSyncGroup(mockOctokit, 'owner/repo', mappings, false, 'bot');

      expect(result).toMatchObject({ success: false });
      expect(result.error).toContain(`Refusing to update branch 'file-sync'`);
      expect(mockOctokit.rest.git.updateRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.createCommit).not.toHaveBeenCalled();
    });

    test('refuses to overwrite an existing branch without an owned open pull request', async () => {
      const mappings = parseFileSyncConfig([
        { name: 'Renovate configuration', source: './renovate.json', target: 'renovate.json' }
      ]);
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100644 };
      mockFs.lstatSync.mockReturnValue(file);
      mockFs.readFileSync.mockReturnValue(Buffer.from('{"extends": []}\n'));
      mockOctokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef.mockImplementation(({ ref }) =>
        Promise.resolve({ data: { object: { sha: ref === 'heads/main' ? 'base-commit' : 'existing-branch' } } })
      );
      mockOctokit.rest.git.getCommit.mockResolvedValue({ data: { tree: { sha: 'base-tree' } } });
      mockOctokit.rest.git.getTree.mockResolvedValue({ data: { tree: [] } });

      const result = await syncFileSyncGroup(mockOctokit, 'owner/repo', mappings, false, 'bot');

      expect(result).toMatchObject({ success: false });
      expect(result.error).toContain(`Refusing to overwrite existing branch 'file-sync'`);
      expect(mockOctokit.rest.git.createBlob).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.updateRef).not.toHaveBeenCalled();
    });

    test('reuses an unchanged action-owned branch from a closed pull request', async () => {
      const mappings = parseFileSyncConfig([
        { name: 'Renovate configuration', source: './renovate.json', target: 'renovate.json' }
      ]);
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100644 };
      mockFs.lstatSync.mockReturnValue(file);
      mockFs.readFileSync.mockReturnValue(Buffer.from('{"extends": []}\n'));
      mockOctokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
      mockOctokit.rest.pulls.list.mockImplementation(({ state }) =>
        Promise.resolve({
          data:
            state === 'closed'
              ? [
                  {
                    number: 18,
                    user: { login: 'bot' },
                    base: { ref: 'main' },
                    head: { sha: 'closed-pr-branch' }
                  }
                ]
              : []
        })
      );
      mockOctokit.rest.git.getRef.mockImplementation(({ ref }) =>
        Promise.resolve({
          data: { object: { sha: ref === 'heads/main' ? 'base-commit' : 'closed-pr-branch' } }
        })
      );
      mockOctokit.rest.git.getCommit.mockResolvedValue({ data: { tree: { sha: 'base-tree' } } });
      mockOctokit.rest.git.getTree.mockResolvedValue({ data: { tree: [] } });
      mockOctokit.rest.git.createBlob.mockResolvedValue({ data: { sha: 'new-blob' } });
      mockOctokit.rest.git.createTree.mockResolvedValue({ data: { sha: 'new-tree' } });
      mockOctokit.rest.git.createCommit.mockResolvedValue({ data: { sha: 'new-commit' } });
      mockOctokit.rest.pulls.create.mockResolvedValue({ data: { number: 23, html_url: 'https://example.test/pr/23' } });

      const result = await syncFileSyncGroup(mockOctokit, 'owner/repo', mappings, false, 'bot');

      expect(result).toMatchObject({ success: true, fileSync: 'created', prNumber: 23 });
      expect(mockOctokit.rest.git.updateRef).toHaveBeenCalledWith(
        expect.objectContaining({ ref: 'heads/file-sync', sha: 'new-commit', force: true })
      );
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
    });

    test('refuses to overwrite a branch created after the preflight check', async () => {
      const mappings = parseFileSyncConfig([
        { name: 'Renovate configuration', source: './renovate.json', target: 'renovate.json' }
      ]);
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100644 };
      mockFs.lstatSync.mockReturnValue(file);
      mockFs.readFileSync.mockReturnValue(Buffer.from('{"extends": []}\n'));
      mockOctokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      let branchChecks = 0;
      mockOctokit.rest.git.getRef.mockImplementation(({ ref }) => {
        if (ref === 'heads/file-sync') {
          branchChecks++;
          if (branchChecks === 1) {
            const error = new Error('Not found');
            error.status = 404;
            return Promise.reject(error);
          }
          return Promise.resolve({ data: { object: { sha: 'raced-branch' } } });
        }
        return Promise.resolve({ data: { object: { sha: 'base-commit' } } });
      });
      mockOctokit.rest.git.getCommit.mockResolvedValue({ data: { tree: { sha: 'base-tree' } } });
      mockOctokit.rest.git.getTree.mockResolvedValue({ data: { tree: [] } });
      mockOctokit.rest.git.createBlob.mockResolvedValue({ data: { sha: 'new-blob' } });
      mockOctokit.rest.git.createTree.mockResolvedValue({ data: { sha: 'new-tree' } });
      mockOctokit.rest.git.createCommit.mockResolvedValue({ data: { sha: 'new-commit' } });
      const branchExistsError = new Error('Reference already exists');
      branchExistsError.status = 422;
      mockOctokit.rest.git.createRef.mockRejectedValueOnce(branchExistsError);

      const result = await syncFileSyncGroup(mockOctokit, 'owner/repo', mappings, false, 'bot');

      expect(result).toMatchObject({ success: false });
      expect(result.error).toContain(
        `Refusing to overwrite file-sync branch 'file-sync' because it appeared after the safety check`
      );
      expect(mockOctokit.rest.git.createRef).toHaveBeenCalled();
      expect(mockOctokit.rest.git.updateRef).not.toHaveBeenCalled();
    });
  });

  describe('filterRepositoriesByCustomProperty', () => {
    test('should throw error when owner is not specified', async () => {
      await expect(filterRepositoriesByCustomProperty(mockOctokit, '', 'environment', ['production'])).rejects.toThrow(
        'Owner (organization) must be specified when filtering by custom property'
      );
    });

    test('should throw error when property name is not specified', async () => {
      await expect(filterRepositoriesByCustomProperty(mockOctokit, 'my-org', '', ['production'])).rejects.toThrow(
        'Custom property name must be specified'
      );
    });

    test('should throw error when property values are not specified', async () => {
      await expect(filterRepositoriesByCustomProperty(mockOctokit, 'my-org', 'environment', [])).rejects.toThrow(
        'At least one custom property value must be specified'
      );
    });

    test('should throw error when owner is not an organization (404)', async () => {
      const notFoundError = new Error('Not found');
      notFoundError.status = 404;
      mockOctokit.rest.orgs.get.mockRejectedValue(notFoundError);

      await expect(
        filterRepositoriesByCustomProperty(mockOctokit, 'user-account', 'environment', ['production'])
      ).rejects.toThrow('Custom properties are only available for organizations');
    });

    test('should rethrow non-404 errors from org check', async () => {
      const permissionError = new Error('Forbidden');
      permissionError.status = 403;
      mockOctokit.rest.orgs.get.mockRejectedValue(permissionError);

      await expect(
        filterRepositoriesByCustomProperty(mockOctokit, 'my-org', 'environment', ['production'])
      ).rejects.toThrow('Forbidden');
    });

    test('should filter repositories by custom property successfully', async () => {
      // Mock organization check
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });

      // Mock org-level properties API
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_id: 1,
            repository_name: 'repo1',
            repository_full_name: 'my-org/repo1',
            properties: [{ property_name: 'environment', value: 'production' }]
          },
          {
            repository_id: 2,
            repository_name: 'repo2',
            repository_full_name: 'my-org/repo2',
            properties: [{ property_name: 'environment', value: 'staging' }]
          }
        ]
      });

      const result = await filterRepositoriesByCustomProperty(mockOctokit, 'my-org', 'environment', ['production']);

      expect(result).toEqual([{ repo: 'my-org/repo1' }]);
      expect(mockCore.info).toHaveBeenCalledWith(
        expect.stringContaining('Fetching repositories with custom property "environment"')
      );
      expect(mockCore.info).toHaveBeenCalledWith(
        expect.stringContaining('Found 1 repositories matching custom property filter')
      );
    });

    test('should handle repositories without custom properties', async () => {
      // Mock organization check
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });

      // Mock org-level properties API with repos that have no matching properties
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_id: 1,
            repository_name: 'repo1',
            repository_full_name: 'my-org/repo1',
            properties: [] // No properties
          }
        ]
      });

      const result = await filterRepositoriesByCustomProperty(mockOctokit, 'my-org', 'environment', ['production']);

      expect(result).toEqual([]);
    });
  });

  describe('parseConfigWithRules', () => {
    test('should throw error when rules array is missing', async () => {
      const config = { owner: 'my-org' };
      await expect(parseConfigWithRules(config, mockOctokit)).rejects.toThrow(
        'Configuration must contain a "rules" array'
      );
    });

    test('should throw error when owner is missing', async () => {
      const config = { rules: [] };
      await expect(parseConfigWithRules(config, mockOctokit)).rejects.toThrow('Configuration must specify an "owner"');
    });

    test('should throw error when rule has no selector', async () => {
      const config = {
        owner: 'my-org',
        rules: [{ settings: { 'allow-squash-merge': true } }]
      };
      await expect(parseConfigWithRules(config, mockOctokit)).rejects.toThrow('Rule 1 must have a "selector" property');
    });

    test('should process custom-property selector', async () => {
      // Mock organization check
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });

      // Mock org-level properties API
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_id: 1,
            repository_name: 'repo1',
            repository_full_name: 'my-org/repo1',
            properties: [{ property_name: 'environment', value: 'production' }]
          },
          {
            repository_id: 2,
            repository_name: 'repo2',
            repository_full_name: 'my-org/repo2',
            properties: [{ property_name: 'environment', value: 'staging' }]
          }
        ]
      });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              'custom-property': {
                name: 'environment',
                values: ['production']
              }
            },
            settings: {
              'allow-squash-merge': true,
              'code-scanning': true
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        {
          repo: 'my-org/repo1',
          'allow-squash-merge': true,
          'code-scanning': true
        }
      ]);
    });

    test('should handle scalar value in custom-property selector (values: production)', async () => {
      // Mock organization check
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });

      // Mock org-level properties API
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_id: 1,
            repository_name: 'repo1',
            repository_full_name: 'my-org/repo1',
            properties: [{ property_name: 'environment', value: 'production' }]
          }
        ]
      });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              'custom-property': {
                name: 'environment',
                values: 'production' // Scalar instead of array
              }
            },
            settings: {
              'allow-squash-merge': true
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        {
          repo: 'my-org/repo1',
          'allow-squash-merge': true
        }
      ]);
    });

    test('should throw error for invalid values type in custom-property selector', async () => {
      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              'custom-property': {
                name: 'environment',
                values: { invalid: 'object' }
              }
            },
            settings: {
              'allow-squash-merge': true
            }
          }
        ]
      };

      await expect(parseConfigWithRules(config, mockOctokit)).rejects.toThrow(
        'Rule 1: custom-property "values" must be a scalar or an array of scalars'
      );
    });

    test('should throw error when custom-property name is not a string', async () => {
      const configWithNumber = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              'custom-property': {
                name: 123,
                values: ['production']
              }
            },
            settings: { 'allow-squash-merge': true }
          }
        ]
      };

      await expect(parseConfigWithRules(configWithNumber, mockOctokit)).rejects.toThrow(
        'Rule 1: custom-property selector "name" must be a non-empty string'
      );

      const configWithEmpty = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              'custom-property': {
                name: '  ',
                values: ['production']
              }
            },
            settings: { 'allow-squash-merge': true }
          }
        ]
      };

      await expect(parseConfigWithRules(configWithEmpty, mockOctokit)).rejects.toThrow(
        'Rule 1: custom-property selector "name" must be a non-empty string'
      );
    });

    test('should not allow rule.settings to overwrite repo field', async () => {
      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              repos: ['my-org/correct-repo']
            },
            settings: {
              repo: 'my-org/wrong-repo', // Accidental repo field should be ignored
              'allow-squash-merge': true
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        {
          repo: 'my-org/correct-repo', // Should preserve the correct repo name
          'allow-squash-merge': true
        }
      ]);
    });

    test('should process explicit repos selector', async () => {
      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              repos: ['my-org/repo1', 'repo2'] // Test both full name and short name
            },
            settings: {
              'delete-branch-on-merge': true
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        { repo: 'my-org/repo1', 'delete-branch-on-merge': true },
        { repo: 'my-org/repo2', 'delete-branch-on-merge': true }
      ]);
    });

    test('should process all selector', async () => {
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });
      mockOctokit.rest.repos.listForOrg.mockResolvedValueOnce({
        data: [
          { full_name: 'my-org/repo1', fork: false },
          { full_name: 'my-org/repo2', fork: true }
        ]
      });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              all: true
            },
            settings: {
              'delete-branch-on-merge': true
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        { repo: 'my-org/repo1', 'delete-branch-on-merge': true },
        { repo: 'my-org/repo2', 'delete-branch-on-merge': true }
      ]);
    });

    test('should only include repositories owned by the user for all selector', async () => {
      mockOctokit.rest.orgs.get.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.listForAuthenticatedUser.mockResolvedValueOnce({
        data: [
          { full_name: 'my-user/repo1', owner: { login: 'my-user' }, fork: false, private: true },
          { full_name: 'other/repo2', owner: { login: 'other' }, fork: false },
          { full_name: 'MY-USER/repo3', owner: { login: 'MY-USER' }, fork: false }
        ]
      });

      const config = {
        owner: 'my-user',
        rules: [
          {
            selector: {
              all: true
            },
            settings: {
              'delete-branch-on-merge': true
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        { repo: 'my-user/repo1', 'delete-branch-on-merge': true },
        { repo: 'MY-USER/repo3', 'delete-branch-on-merge': true }
      ]);
      expect(mockOctokit.rest.repos.listForAuthenticatedUser).toHaveBeenCalledWith({
        visibility: 'all',
        per_page: 100,
        page: 1
      });
      expect(mockOctokit.rest.repos.listForUser).not.toHaveBeenCalled();
    });

    test('should filter all selector by fork status', async () => {
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });
      mockOctokit.rest.repos.listForOrg.mockResolvedValueOnce({
        data: [
          { full_name: 'my-org/repo1', fork: false, visibility: 'public' },
          { full_name: 'my-org/repo2', fork: true, visibility: 'public' },
          { full_name: 'my-org/repo3', fork: false, visibility: 'private' }
        ]
      });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              all: true,
              fork: false
            },
            settings: {
              'dependabot-alerts': true
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        { repo: 'my-org/repo1', 'dependabot-alerts': true },
        { repo: 'my-org/repo3', 'dependabot-alerts': true }
      ]);
      // Should not call repos.get since metadata comes from listForOrg
      expect(mockOctokit.rest.repos.get).not.toHaveBeenCalled();
    });

    test('should filter explicit repos selector by fork status', async () => {
      mockOctokit.rest.repos.get
        .mockResolvedValueOnce({ data: { fork: true } })
        .mockResolvedValueOnce({ data: { fork: false } });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              repos: ['my-org/repo1', 'my-org/repo2'],
              fork: true
            },
            settings: {
              'dependabot-alerts': false
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([{ repo: 'my-org/repo1', 'dependabot-alerts': false }]);
    });

    test('should throw error for invalid repos selector entries', async () => {
      const configWithNumber = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              repos: ['my-org/repo1', 123]
            },
            settings: { 'delete-branch-on-merge': true }
          }
        ]
      };

      await expect(parseConfigWithRules(configWithNumber, mockOctokit)).rejects.toThrow(
        'Rule 1: repos selector entry 2 must be a non-empty string, got: number'
      );

      const configWithEmpty = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              repos: ['my-org/repo1', '  ']
            },
            settings: { 'delete-branch-on-merge': true }
          }
        ]
      };

      await expect(parseConfigWithRules(configWithEmpty, mockOctokit)).rejects.toThrow(
        'Rule 1: repos selector entry 2 must be a non-empty string, got: string'
      );
    });

    test('should merge settings from multiple rules', async () => {
      // Mock organization check
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });

      // Mock org-level properties API
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_id: 1,
            repository_name: 'repo1',
            repository_full_name: 'my-org/repo1',
            properties: [{ property_name: 'environment', value: 'production' }]
          }
        ]
      });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              'custom-property': {
                name: 'environment',
                values: ['production']
              }
            },
            settings: {
              'allow-squash-merge': true,
              'code-scanning': true
            }
          },
          {
            selector: {
              repos: ['my-org/repo1']
            },
            settings: {
              'code-scanning': false, // Override from first rule
              'immutable-releases': true
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        {
          repo: 'my-org/repo1',
          'allow-squash-merge': true,
          'code-scanning': false, // Later rule overrides
          'immutable-releases': true
        }
      ]);
    });

    test('should combine and deduplicate ruleset files from matching rules', async () => {
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });
      mockOctokit.rest.repos.listForOrg.mockResolvedValueOnce({
        data: [{ full_name: 'my-org/repo1', fork: false }]
      });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: { repos: ['my-org/repo1'] },
            settings: {
              'rulesets-file': 'rulesets/pr.json\nrulesets/status-checks.json'
            }
          },
          {
            selector: { all: true },
            settings: {
              'rulesets-file': ['rulesets/status-checks.json', 'rulesets/signed-commits.json']
            }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        {
          repo: 'my-org/repo1',
          'rulesets-file': ['rulesets/pr.json', 'rulesets/status-checks.json', 'rulesets/signed-commits.json']
        }
      ]);
    });

    test.each([
      ['relative aliases', '', 'rulesets/ci.json', './rulesets/ci.json', ['rulesets/ci.json']],
      ['parent directory aliases', '', 'rulesets/ci.json', 'rulesets/nested/../ci.json', ['rulesets/ci.json']],
      ['absolute aliases', '', 'rulesets/ci.json', nodePath.resolve('rulesets/ci.json'), ['rulesets/ci.json']],
      [
        'absolute aliases with base-path',
        './config/',
        'rulesets/ci.json',
        nodePath.resolve('config/rulesets/ci.json'),
        ['rulesets/ci.json']
      ],
      [
        'distinct absolute paths with base-path',
        './config/',
        'rulesets/ci.json',
        nodePath.resolve('rulesets/ci.json'),
        ['rulesets/ci.json', nodePath.resolve('rulesets/ci.json')]
      ],
      [
        'absolute aliases with whitespace-only base-path',
        '   ',
        'rulesets/ci.json',
        nodePath.resolve('rulesets/ci.json'),
        ['rulesets/ci.json']
      ]
    ])('should handle %s when combining ruleset files', async (_name, basePath, existing, incoming, expected) => {
      const config = {
        owner: 'my-org',
        'base-path': basePath,
        rules: [existing, incoming].map(value => ({
          selector: { repos: ['my-org/repo1'] },
          settings: { 'rulesets-file': value }
        }))
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([{ repo: 'my-org/repo1', 'rulesets-file': expected }]);
    });

    test.each([
      ['empty array', []],
      ['empty string', ''],
      ['null', null]
    ])('should keep inherited ruleset files when a later rule contributes an %s', async (_name, value) => {
      const config = {
        owner: 'my-org',
        rules: ['rulesets/baseline.json', value].map(files => ({
          selector: { repos: ['my-org/repo1'] },
          settings: { 'rulesets-file': files }
        }))
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([{ repo: 'my-org/repo1', 'rulesets-file': ['rulesets/baseline.json'] }]);
    });

    test('should reject an invalid base-path when combining ruleset files', async () => {
      const config = {
        owner: 'my-org',
        'base-path': 123,
        rules: ['rulesets/baseline.json', 'rulesets/strict.json'].map(files => ({
          selector: { repos: ['my-org/repo1'] },
          settings: { 'rulesets-file': files }
        }))
      };

      await expect(parseConfigWithRules(config, mockOctokit)).rejects.toThrow(
        `'base-path' must be a string, got number`
      );
    });

    test('should preserve array filenames containing delimiters across three matching rules', async () => {
      const config = {
        owner: 'my-org',
        rules: [
          ['rulesets/ci,primary.json', 'rulesets/ci\nprimary.json'],
          'rulesets/other.json, rulesets/extra.json\nrulesets/last.json',
          ['rulesets/ci,primary.json']
        ].map(files => ({
          selector: { repos: ['my-org/repo1'] },
          settings: { 'rulesets-file': files }
        }))
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([
        {
          repo: 'my-org/repo1',
          'rulesets-file': [
            'rulesets/ci,primary.json',
            'rulesets/ci\nprimary.json',
            'rulesets/other.json',
            'rulesets/extra.json',
            'rulesets/last.json'
          ]
        }
      ]);
    });

    test('should sync layered files separately without splitting filenames or syncing aliases twice', async () => {
      setMockFileContent('layered rules');
      setMockYamlContent({
        owner: 'my-org',
        'base-path': './config/',
        rules: [
          'rulesets/baseline.json',
          ['./rulesets/baseline.json', 'rulesets/strict,extra.json'],
          nodePath.resolve('config/rulesets/baseline.json')
        ].map(files => ({
          selector: { repos: ['my-org/repo1'] },
          settings: { 'rulesets-file': files }
        }))
      });

      const [repoConfig] = await parseRepositories('', 'settings-config.yml', '', mockOctokit);
      expect(repoConfig['rulesets-file']).toEqual([
        'config/rulesets/baseline.json',
        'config/rulesets/strict,extra.json'
      ]);

      const baseline = { name: 'Baseline', target: 'branch', enforcement: 'active', rules: [{ type: 'deletion' }] };
      const strict = { name: 'Strict', target: 'branch', enforcement: 'active', rules: [{ type: 'creation' }] };
      setMockFileContent(JSON.stringify(baseline), 'config/rulesets/baseline.json');
      setMockFileContent(JSON.stringify(strict), 'config/rulesets/strict,extra.json');
      mockOctokit.paginate.mockResolvedValue([]);
      mockOctokit.rest.repos.createRepoRuleset
        .mockResolvedValueOnce({ data: { id: 101, name: 'Baseline' } })
        .mockResolvedValueOnce({ data: { id: 102, name: 'Strict' } });

      const result = await syncRepositoryRulesets(
        mockOctokit,
        repoConfig.repo,
        parseRulesetsFileValue(repoConfig['rulesets-file']),
        false,
        false
      );

      expect(result.success).toBe(true);
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenCalledTimes(2);
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenNthCalledWith(1, {
        ...baseline,
        owner: 'my-org',
        repo: 'repo1'
      });
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenNthCalledWith(2, {
        ...strict,
        owner: 'my-org',
        repo: 'repo1'
      });
      expect(mockCore.warning).not.toHaveBeenCalled();
      expect(mockCore.setFailed).not.toHaveBeenCalled();
    });

    test('should handle multiple repos from different rules', async () => {
      // Mock organization check
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });

      // Mock org-level properties API
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_id: 1,
            repository_name: 'repo1',
            repository_full_name: 'my-org/repo1',
            properties: [{ property_name: 'env', value: 'prod' }]
          },
          {
            repository_id: 2,
            repository_name: 'repo2',
            repository_full_name: 'my-org/repo2',
            properties: [{ property_name: 'env', value: 'staging' }]
          }
        ]
      });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              'custom-property': { name: 'env', values: ['prod'] }
            },
            settings: { 'code-scanning': true }
          },
          {
            selector: {
              repos: ['my-org/repo3']
            },
            settings: { 'allow-squash-merge': true }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toHaveLength(2);
      expect(result).toContainEqual({ repo: 'my-org/repo1', 'code-scanning': true });
      expect(result).toContainEqual({ repo: 'my-org/repo3', 'allow-squash-merge': true });
    });

    test('should include repos from rules without settings (applies default workflow settings)', async () => {
      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: { repos: ['my-org/repo1'] }
            // No settings - should still include the repo for default workflow settings
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([{ repo: 'my-org/repo1' }]);
    });

    test('should throw error when settings is not an object', async () => {
      const configWithString = {
        owner: 'my-org',
        rules: [
          {
            selector: { repos: ['my-org/repo1'] },
            settings: 'not an object'
          }
        ]
      };

      await expect(parseConfigWithRules(configWithString, mockOctokit)).rejects.toThrow(
        'Rule 1: settings must be an object, got string'
      );

      const configWithArray = {
        owner: 'my-org',
        rules: [
          {
            selector: { repos: ['my-org/repo1'] },
            settings: ['not', 'an', 'object']
          }
        ]
      };

      await expect(parseConfigWithRules(configWithArray, mockOctokit)).rejects.toThrow(
        'Rule 1: settings must be an object, got array'
      );
    });

    test('should throw error when settings is explicitly null', async () => {
      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: { repos: ['my-org/repo1'] },
            settings: null
          }
        ]
      };

      await expect(parseConfigWithRules(config, mockOctokit)).rejects.toThrow('Rule 1: settings must be an object');
    });

    test('should throw error when selector fork filter is not a boolean', async () => {
      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              repos: ['my-org/repo1'],
              fork: 'true'
            },
            settings: { 'allow-squash-merge': true }
          }
        ]
      };

      await expect(parseConfigWithRules(config, mockOctokit)).rejects.toThrow(
        'Rule 1: selector "fork" must be a boolean, got string'
      );
    });

    test('should throw error when selector visibility filter is invalid', async () => {
      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              repos: ['my-org/repo1'],
              visibility: 'secret'
            },
            settings: { 'allow-squash-merge': true }
          }
        ]
      };

      await expect(parseConfigWithRules(config, mockOctokit)).rejects.toThrow(
        'Rule 1: selector "visibility" must be one of: public, private, internal (got secret)'
      );
    });

    test('should process visibility filter with all selector', async () => {
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });
      mockOctokit.rest.repos.listForOrg.mockResolvedValue({
        data: [
          { full_name: 'my-org/public-repo', visibility: 'public' },
          { full_name: 'my-org/private-repo', visibility: 'private' },
          { full_name: 'my-org/internal-repo', visibility: 'internal' }
        ]
      });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              all: true,
              visibility: 'private'
            },
            settings: { 'allow-squash-merge': true }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([{ repo: 'my-org/private-repo', 'allow-squash-merge': true }]);
    });

    test('should process visibility filter with repos selector', async () => {
      mockOctokit.rest.repos.get
        .mockResolvedValueOnce({ data: { full_name: 'my-org/public-repo', visibility: 'public' } })
        .mockResolvedValueOnce({ data: { full_name: 'my-org/private-repo', visibility: 'private' } });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              repos: ['my-org/public-repo', 'my-org/private-repo'],
              visibility: 'private'
            },
            settings: { 'allow-squash-merge': true }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([{ repo: 'my-org/private-repo', 'allow-squash-merge': true }]);
    });

    test('should process visibility filter with custom-property selector', async () => {
      mockOctokit.rest.orgs.get.mockResolvedValue({ data: { login: 'my-org' } });
      mockOctokit.request.mockResolvedValueOnce({
        data: [
          {
            repository_full_name: 'my-org/public-repo',
            properties: [{ property_name: 'team', value: 'platform' }]
          },
          {
            repository_full_name: 'my-org/private-repo',
            properties: [{ property_name: 'team', value: 'platform' }]
          }
        ]
      });
      mockOctokit.rest.repos.get
        .mockResolvedValueOnce({ data: { full_name: 'my-org/public-repo', visibility: 'public' } })
        .mockResolvedValueOnce({ data: { full_name: 'my-org/private-repo', visibility: 'private' } });

      const config = {
        owner: 'my-org',
        rules: [
          {
            selector: {
              'custom-property': {
                name: 'team',
                value: 'platform'
              },
              visibility: 'private'
            },
            settings: { 'allow-squash-merge': true }
          }
        ]
      };

      const result = await parseConfigWithRules(config, mockOctokit);

      expect(result).toEqual([{ repo: 'my-org/private-repo', 'allow-squash-merge': true }]);
    });
  });

  describe('updateRepositorySettings', () => {
    test('should update repository settings successfully', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          allow_merge_commit: true,
          allow_rebase_merge: false,
          allow_auto_merge: false,
          delete_branch_on_merge: false,
          allow_update_branch: false,
          has_wiki: true,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = {
        allow_squash_merge: true,
        allow_merge_commit: false,
        allow_rebase_merge: true,
        allow_auto_merge: true,
        delete_branch_on_merge: true,
        allow_update_branch: true,
        has_wiki: false
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.repository).toBe('owner/repo');
      expect(result.changes.length).toBe(7);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        allow_squash_merge: true,
        allow_merge_commit: false,
        allow_rebase_merge: true,
        allow_auto_merge: true,
        delete_branch_on_merge: true,
        allow_update_branch: true,
        has_wiki: false
      });
    });

    test('should disable the repository wiki', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          has_wiki: true,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        { has_wiki: false },
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.changes).toEqual([{ setting: 'has_wiki', from: true, to: false }]);
      expect(result.subResults).toEqual([
        expect.objectContaining({
          kind: 'settings',
          message: 'settings: wiki'
        })
      ]);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        has_wiki: false
      });
    });

    test('should disable repository projects', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          has_projects: true,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        { has_projects: false },
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.changes).toEqual([{ setting: 'has_projects', from: true, to: false }]);
      expect(result.subResults).toEqual([
        expect.objectContaining({
          kind: 'settings',
          message: 'settings: projects'
        })
      ]);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        has_projects: false
      });
    });

    test('should enable CodeQL scanning when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Not found'), { status: 404 })
      );
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockResolvedValue({});

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(mockOctokit, 'owner/repo', settings, true, null, null, null, false);

      expect(result.success).toBe(true);
      expect(result.codeScanningEnabled).toBe(true);
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        state: 'configured',
        query_suite: 'default'
      });
    });

    test('should disable CodeQL scanning when requested and currently configured', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockResolvedValue({
        data: { state: 'configured' }
      });
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockResolvedValue({});

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.codeScanningDisabled).toBe(true);
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        state: 'not-configured',
        query_suite: 'default'
      });
    });

    test('should not disable CodeQL scanning when already not configured', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Not found'), { status: 404 })
      );

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.codeScanningUnchanged).toBe(true);
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).not.toHaveBeenCalled();
    });

    test('should treat 403 as not-configured when disabling code scanning (non-GHAS repo)', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Code scanning is not enabled for this repository'), { status: 403 })
      );

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.codeScanningUnchanged).toBe(true);
      expect(result.codeScanningWarning).toBeUndefined();
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).not.toHaveBeenCalled();
    });

    test('should surface warning on 403 when enabling code scanning (non-GHAS repo)', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Code scanning is not enabled for this repository'), { status: 403 })
      );

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(mockOctokit, 'owner/repo', settings, true, null, null, null, false);

      expect(result.success).toBe(true);
      expect(result.codeScanningWarning).toContain('Could not process CodeQL');
      expect(result.codeScanningWarning).toContain('Code scanning is not enabled');
      expect(result.hasWarnings).toBe(true);
    });

    test('should detect CodeQL disable change in dry-run mode', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockResolvedValue({
        data: { state: 'configured' }
      });

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(mockOctokit, 'owner/repo', settings, false, null, null, null, true);

      expect(result.success).toBe(true);
      expect(result.codeScanningWouldDisable).toBe(true);
      expect(result.codeScanningChange).toEqual({
        from: 'configured',
        to: 'not-configured'
      });
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).not.toHaveBeenCalled();
    });

    test('should handle CodeQL setup failures gracefully', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Not found'), { status: 404 })
      );
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockRejectedValue(new Error('Language not supported'));

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(mockOctokit, 'owner/repo', settings, true, null, null, null, false);

      expect(result.success).toBe(true);
      expect(result.codeScanningWarning).toContain('Could not process CodeQL');
      expect(result.codeScanningWarning).toContain('Language not supported');
    });

    test('should update topics when provided', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.repos.getAllTopics.mockResolvedValue({
        data: { names: ['old-topic'] }
      });
      mockOctokit.rest.repos.replaceAllTopics.mockResolvedValue({});

      const settings = { allow_squash_merge: true };
      const topics = ['javascript', 'github-actions', 'automation'];

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        topics,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.topicsUpdated).toBe(true);
      expect(result.topicsChange).toBeDefined();
      expect(result.topicsChange.from).toEqual(['old-topic']);
      expect(result.topicsChange.to).toEqual(topics);
      expect(result.topicsChange.added).toEqual(['javascript', 'github-actions', 'automation']);
      expect(result.topicsChange.removed).toEqual(['old-topic']);
      expect(mockOctokit.rest.repos.replaceAllTopics).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        names: topics
      });
    });

    test('should handle topics update failures gracefully', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.repos.getAllTopics.mockRejectedValue(new Error('Topics fetch failed'));

      const settings = { allow_squash_merge: true };
      const topics = ['test'];

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        topics,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.topicsWarning).toContain('Could not process topics');
    });

    test('should not update topics when null', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(mockOctokit.rest.repos.getAllTopics).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.replaceAllTopics).not.toHaveBeenCalled();
    });

    test('should enable immutable releases when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET to return 404 (not enabled)
      mockOctokit.request.mockRejectedValueOnce({ status: 404 });
      // Mock PUT to enable
      mockOctokit.request.mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        true,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.immutableReleasesUpdated).toBe(true);
      expect(result.immutableReleasesChange).toBeDefined();
      expect(result.immutableReleasesChange.from).toBe(false);
      expect(result.immutableReleasesChange.to).toBe(true);
      expect(mockOctokit.request).toHaveBeenCalledWith('GET /repos/{owner}/{repo}/immutable-releases', {
        owner: 'owner',
        repo: 'repo'
      });
      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/immutable-releases', {
        owner: 'owner',
        repo: 'repo'
      });
    });

    test('should disable immutable releases when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET to return success with enabled: true
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: true, enforced_by_owner: false } });
      // Mock DELETE to disable
      mockOctokit.request.mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        false,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.immutableReleasesUpdated).toBe(true);
      expect(result.immutableReleasesChange).toBeDefined();
      expect(result.immutableReleasesChange.from).toBe(true);
      expect(result.immutableReleasesChange.to).toBe(false);
      expect(mockOctokit.request).toHaveBeenCalledWith('DELETE /repos/{owner}/{repo}/immutable-releases', {
        owner: 'owner',
        repo: 'repo'
      });
    });

    test('should handle immutable releases already in desired state', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET to return success with enabled: true (already enabled)
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: true, enforced_by_owner: false } });

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        true,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.immutableReleasesUnchanged).toBe(true);
      expect(result.currentImmutableReleases).toBe(true);
      // Should only call GET, not PUT
      expect(mockOctokit.request).toHaveBeenCalledTimes(1);
    });

    test('should handle immutable releases failures gracefully', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.request.mockRejectedValue(new Error('Insufficient permissions'));

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        true,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.immutableReleasesWarning).toContain('Could not process immutable releases');
      expect(result.immutableReleasesWarning).toContain('Insufficient permissions');
    });

    test('should handle immutable releases when API returns enabled: false', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET to return success with enabled: false (not enabled)
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: false, enforced_by_owner: false } });
      // Mock PUT to enable
      mockOctokit.request.mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        true,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.currentImmutableReleases).toBe(false);
      expect(result.immutableReleasesUpdated).toBe(true);
      expect(result.immutableReleasesChange).toBeDefined();
      expect(result.immutableReleasesChange.from).toBe(false);
      expect(result.immutableReleasesChange.to).toBe(true);
    });

    test('should not check immutable releases when null', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = { allow_squash_merge: true };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      // request should not be called at all when immutableReleases is null
      expect(mockOctokit.request).not.toHaveBeenCalled();
    });

    test('should enable secret scanning when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true },
          security_and_analysis: {
            secret_scanning: { status: 'disabled' }
          }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: true,
        secretScanningPushProtection: null,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.secretScanningUpdated).toBe(true);
      expect(result.secretScanningChange).toBeDefined();
      expect(result.secretScanningChange.from).toBe(false);
      expect(result.secretScanningChange.to).toBe(true);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith(
        expect.objectContaining({
          security_and_analysis: {
            secret_scanning: { status: 'enabled' }
          }
        })
      );
    });

    test('should handle secret scanning already enabled', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true },
          security_and_analysis: {
            secret_scanning: { status: 'enabled' }
          }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: true,
        secretScanningPushProtection: null,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.secretScanningUnchanged).toBe(true);
      expect(result.currentSecretScanning).toBe(true);
    });

    test('should handle secret scanning failures gracefully', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true },
          security_and_analysis: {
            secret_scanning: { status: 'disabled' }
          }
        }
      });
      mockOctokit.rest.repos.update
        .mockResolvedValueOnce({}) // First call for settings
        .mockRejectedValueOnce(new Error('Secret scanning not available')); // Second call for security

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: true,
        secretScanningPushProtection: null,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.secretScanningWarning).toContain('Could not process secret scanning');
    });

    test('should enable secret scanning push protection when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true },
          security_and_analysis: {
            secret_scanning: { status: 'enabled' },
            secret_scanning_push_protection: { status: 'disabled' }
          }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: true,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.secretScanningPushProtectionUpdated).toBe(true);
      expect(result.secretScanningPushProtectionChange).toBeDefined();
      expect(result.secretScanningPushProtectionChange.from).toBe(false);
      expect(result.secretScanningPushProtectionChange.to).toBe(true);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith(
        expect.objectContaining({
          security_and_analysis: {
            secret_scanning_push_protection: { status: 'enabled' }
          }
        })
      );
    });

    test('should handle secret scanning push protection already enabled', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true },
          security_and_analysis: {
            secret_scanning: { status: 'enabled' },
            secret_scanning_push_protection: { status: 'enabled' }
          }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: true,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.secretScanningPushProtectionUnchanged).toBe(true);
      expect(result.currentSecretScanningPushProtection).toBe(true);
    });

    test('should disable secret scanning push protection when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true },
          security_and_analysis: {
            secret_scanning: { status: 'enabled' },
            secret_scanning_push_protection: { status: 'enabled' }
          }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: false,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.secretScanningPushProtectionUpdated).toBe(true);
      expect(result.secretScanningPushProtectionChange).toBeDefined();
      expect(result.secretScanningPushProtectionChange.from).toBe(true);
      expect(result.secretScanningPushProtectionChange.to).toBe(false);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith(
        expect.objectContaining({
          security_and_analysis: {
            secret_scanning_push_protection: { status: 'disabled' }
          }
        })
      );
    });

    test('should enable private vulnerability reporting when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: false } }).mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: true,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.privateVulnerabilityReportingUpdated).toBe(true);
      expect(result.privateVulnerabilityReportingChange).toEqual({ from: false, to: true });
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'PUT /repos/{owner}/{repo}/private-vulnerability-reporting',
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo'
        })
      );
    });

    test('should disable private vulnerability reporting when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: true } }).mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: false,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.privateVulnerabilityReportingUpdated).toBe(true);
      expect(result.privateVulnerabilityReportingChange).toEqual({ from: true, to: false });
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/private-vulnerability-reporting',
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo'
        })
      );
    });

    test('should handle private vulnerability reporting already in desired state', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: true } });

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: true,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.privateVulnerabilityReportingUnchanged).toBe(true);
      expect(result.currentPrivateVulnerabilityReporting).toBe(true);
    });

    test('should handle private vulnerability reporting failures gracefully', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.request.mockRejectedValueOnce(new Error('Private vulnerability reporting not available'));

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: true,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.privateVulnerabilityReportingWarning).toContain(
        'Could not process private vulnerability reporting'
      );
    });

    test('should enable Dependabot alerts when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET to return 404 (disabled)
      mockOctokit.request.mockRejectedValueOnce({ status: 404 });
      // Mock PUT to enable
      mockOctokit.request.mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: null,
        dependabotAlerts: true,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotAlertsUpdated).toBe(true);
      expect(result.dependabotAlertsChange).toBeDefined();
      expect(result.dependabotAlertsChange.from).toBe(false);
      expect(result.dependabotAlertsChange.to).toBe(true);
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'PUT /repos/{owner}/{repo}/vulnerability-alerts',
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo'
        })
      );
    });

    test('should disable Dependabot alerts when requested', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET to return 204 (enabled)
      mockOctokit.request.mockResolvedValueOnce({});
      // Mock DELETE to disable
      mockOctokit.request.mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: null,
        dependabotAlerts: false,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotAlertsUpdated).toBe(true);
      expect(result.dependabotAlertsChange.from).toBe(true);
      expect(result.dependabotAlertsChange.to).toBe(false);
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/vulnerability-alerts',
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo'
        })
      );
    });

    test('should handle Dependabot alerts already in desired state', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET to return 204 (enabled)
      mockOctokit.request.mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: null,
        dependabotAlerts: true,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotAlertsUnchanged).toBe(true);
      expect(result.currentDependabotAlerts).toBe(true);
    });

    test('should handle Dependabot security updates enable', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET to return disabled
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: false } });
      // Mock PUT to enable
      mockOctokit.request.mockResolvedValueOnce({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: null,
        dependabotAlerts: null,
        dependabotSecurityUpdates: true
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotSecurityUpdatesUpdated).toBe(true);
      expect(result.dependabotSecurityUpdatesChange).toBeDefined();
      expect(result.dependabotSecurityUpdatesChange.from).toBe(false);
      expect(result.dependabotSecurityUpdatesChange.to).toBe(true);
    });

    test('should handle security settings in dry-run mode', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true },
          security_and_analysis: {
            secret_scanning: { status: 'disabled' }
          }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});
      // Mock GET for private vulnerability reporting to return disabled
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: false } });
      // Mock GET for Dependabot alerts to return 404 (disabled)
      mockOctokit.request.mockRejectedValueOnce({ status: 404 });
      // Mock GET for Dependabot security updates to return disabled
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: false } });

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: true,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: true,
        dependabotAlerts: true,
        dependabotSecurityUpdates: true
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.dryRun).toBe(true);
      expect(result.secretScanningWouldUpdate).toBe(true);
      expect(result.privateVulnerabilityReportingWouldUpdate).toBe(true);
      expect(result.dependabotAlertsWouldUpdate).toBe(true);
      expect(result.dependabotSecurityUpdatesWouldUpdate).toBe(true);
      // Should not call PUT/DELETE in dry-run mode (only GETs for checking status)
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'PUT /repos/{owner}/{repo}/vulnerability-alerts',
        expect.anything()
      );
    });

    test('should not check security settings when all are null', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = { allow_squash_merge: true };
      const securitySettings = {
        secretScanning: null,
        secretScanningPushProtection: null,
        privateVulnerabilityReporting: null,
        dependabotAlerts: null,
        dependabotSecurityUpdates: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        securitySettings,
        false
      );

      expect(result.success).toBe(true);
      // Should not call request for security settings when all are null
      expect(mockOctokit.request).not.toHaveBeenCalled();
    });

    test('should only update specified settings', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          permissions: { admin: true, push: true, pull: true },
          allow_squash_merge: false,
          allow_merge_commit: null,
          allow_rebase_merge: null,
          allow_auto_merge: null,
          delete_branch_on_merge: false,
          allow_update_branch: null
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = {
        allow_squash_merge: true,
        allow_merge_commit: null,
        allow_rebase_merge: null,
        allow_auto_merge: null,
        delete_branch_on_merge: true,
        allow_update_branch: null
      };

      await updateRepositorySettings(mockOctokit, 'owner/repo', settings, false, null, null, null, false);

      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        allow_squash_merge: true,
        delete_branch_on_merge: true
      });
    });

    test('should update squash and merge commit message settings', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          permissions: { admin: true, push: true, pull: true },
          allow_squash_merge: true,
          squash_merge_commit_title: 'COMMIT_OR_PR_TITLE',
          squash_merge_commit_message: 'COMMIT_MESSAGES',
          allow_merge_commit: true,
          merge_commit_title: 'MERGE_MESSAGE',
          merge_commit_message: 'PR_TITLE'
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = {
        allow_squash_merge: null,
        squash_merge_commit_title: 'PR_TITLE',
        squash_merge_commit_message: 'BLANK',
        allow_merge_commit: null,
        merge_commit_title: 'PR_TITLE',
        merge_commit_message: 'PR_BODY',
        allow_rebase_merge: null,
        allow_auto_merge: null,
        delete_branch_on_merge: null,
        allow_update_branch: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.changes).toEqual(
        expect.arrayContaining([
          { setting: 'squash_merge_commit_title', from: 'COMMIT_OR_PR_TITLE', to: 'PR_TITLE' },
          { setting: 'squash_merge_commit_message', from: 'COMMIT_MESSAGES', to: 'BLANK' },
          { setting: 'merge_commit_title', from: 'MERGE_MESSAGE', to: 'PR_TITLE' },
          { setting: 'merge_commit_message', from: 'PR_TITLE', to: 'PR_BODY' }
        ])
      );
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        squash_merge_commit_title: 'PR_TITLE',
        squash_merge_commit_message: 'BLANK',
        merge_commit_title: 'PR_TITLE',
        merge_commit_message: 'PR_BODY'
      });
    });

    test('should skip null commit message settings', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          permissions: { admin: true, push: true, pull: true },
          allow_squash_merge: true,
          squash_merge_commit_title: 'COMMIT_OR_PR_TITLE',
          squash_merge_commit_message: 'COMMIT_MESSAGES',
          allow_merge_commit: true,
          merge_commit_title: 'MERGE_MESSAGE',
          merge_commit_message: 'PR_TITLE'
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = {
        allow_squash_merge: null,
        squash_merge_commit_title: null,
        squash_merge_commit_message: null,
        allow_merge_commit: null,
        merge_commit_title: null,
        merge_commit_message: null,
        allow_rebase_merge: null,
        allow_auto_merge: null,
        delete_branch_on_merge: null,
        allow_update_branch: null
      };

      await updateRepositorySettings(mockOctokit, 'owner/repo', settings, false, null, null, null, false);

      // Should not call update since no settings are specified
      expect(mockOctokit.rest.repos.update).not.toHaveBeenCalled();
    });

    test('should choose a valid squash title when only squash message is updated', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          permissions: { admin: true, push: true, pull: true },
          allow_squash_merge: true,
          squash_merge_commit_title: 'COMMIT_OR_PR_TITLE',
          squash_merge_commit_message: 'COMMIT_MESSAGES',
          allow_merge_commit: true,
          merge_commit_title: 'MERGE_MESSAGE',
          merge_commit_message: 'PR_TITLE'
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = {
        allow_squash_merge: null,
        squash_merge_commit_title: null,
        squash_merge_commit_message: 'BLANK',
        allow_merge_commit: null,
        merge_commit_title: null,
        merge_commit_message: null,
        allow_rebase_merge: null,
        allow_auto_merge: null,
        delete_branch_on_merge: null,
        allow_update_branch: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        squash_merge_commit_title: 'PR_TITLE',
        squash_merge_commit_message: 'BLANK'
      });
      expect(result.currentSettings).toMatchObject({
        squash_merge_commit_message: 'COMMIT_MESSAGES',
        squash_merge_commit_title: 'COMMIT_OR_PR_TITLE'
      });
      expect(result.changes).toEqual(
        expect.arrayContaining([
          { setting: 'squash_merge_commit_message', from: 'COMMIT_MESSAGES', to: 'BLANK' },
          { setting: 'squash_merge_commit_title', from: 'COMMIT_OR_PR_TITLE', to: 'PR_TITLE' }
        ])
      );
    });

    test('should choose a valid merge title when only merge message is updated', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          permissions: { admin: true, push: true, pull: true },
          allow_squash_merge: true,
          squash_merge_commit_title: 'COMMIT_OR_PR_TITLE',
          squash_merge_commit_message: 'COMMIT_MESSAGES',
          allow_merge_commit: true,
          merge_commit_title: 'MERGE_MESSAGE',
          merge_commit_message: 'PR_TITLE'
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const settings = {
        allow_squash_merge: null,
        squash_merge_commit_title: null,
        squash_merge_commit_message: null,
        allow_merge_commit: null,
        merge_commit_title: null,
        merge_commit_message: 'BLANK',
        allow_rebase_merge: null,
        allow_auto_merge: null,
        delete_branch_on_merge: null,
        allow_update_branch: null
      };

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        merge_commit_title: 'PR_TITLE',
        merge_commit_message: 'BLANK'
      });
      expect(result.currentSettings).toMatchObject({
        merge_commit_message: 'PR_TITLE',
        merge_commit_title: 'MERGE_MESSAGE'
      });
      expect(result.changes).toEqual(
        expect.arrayContaining([
          { setting: 'merge_commit_message', from: 'PR_TITLE', to: 'BLANK' },
          { setting: 'merge_commit_title', from: 'MERGE_MESSAGE', to: 'PR_TITLE' }
        ])
      );
    });

    test('should handle invalid repository format', async () => {
      const settings = { allow_squash_merge: true };
      const result = await updateRepositorySettings(
        mockOctokit,
        'invalid-repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid repository format. Expected "owner/repo"');
    });

    test('should treat archived repositories as unchanged', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          archived: true,
          permissions: { admin: true, push: true, pull: true }
        }
      });

      const settings = { allow_squash_merge: true };
      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.archived).toBe(true);
      expect(result.changes).toEqual([]);
      expect(mockOctokit.rest.repos.update).not.toHaveBeenCalled();
    });

    test('should handle API errors', async () => {
      mockOctokit.rest.repos.get.mockRejectedValue(new Error('API Error'));

      const settings = { allow_squash_merge: true };
      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('API Error');
    });

    test('should handle 403 access denied errors with warning', async () => {
      const error403 = new Error('Forbidden');
      error403.status = 403;
      mockOctokit.rest.repos.get.mockRejectedValue(error403);

      const settings = { allow_squash_merge: true };
      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(false);
      expect(result.accessDenied).toBe(true);
      expect(result.error).toContain('Access denied');
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Access denied to repository owner/repo'));
    });

    test('should handle insufficient permissions when permissions object is missing', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          name: 'repo',
          full_name: 'owner/repo',
          // No permissions object at all
          allow_squash_merge: true
        }
      });

      const settings = { allow_squash_merge: false };
      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(false);
      expect(result.insufficientPermissions).toBe(true);
      expect(result.error).toContain('does not have any access');
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Insufficient permissions for repository owner/repo')
      );
    });

    test('should handle when app is not installed on repository', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          name: 'repo',
          full_name: 'owner/repo',
          permissions: {
            admin: false,
            maintain: false,
            push: false,
            triage: false,
            pull: false
          },
          // Standard repository fields remain readable without administration access.
          has_wiki: true
        }
      });

      const settings = { allow_squash_merge: false };
      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(false);
      expect(result.insufficientPermissions).toBe(true);
      expect(result.error).toContain('Cannot read repository settings');
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('GitHub App may not be installed on this repository')
      );
    });

    test('should allow updates without admin permissions when app has proper permissions', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          name: 'repo',
          full_name: 'owner/repo',
          allow_squash_merge: true, // Has the settings (app has permissions)
          permissions: {
            admin: false, // No admin permission (expected for GitHub Apps)
            push: true,
            pull: true
          }
        }
      });

      const settings = { allow_squash_merge: false };
      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        false,
        null,
        null,
        null,
        false
      );

      expect(result.success).toBe(true);
      expect(result.changes).toHaveLength(1);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalled();
    });

    test('should allow dry-run mode without admin permissions', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          name: 'repo',
          full_name: 'owner/repo',
          allow_squash_merge: false, // Has settings (app is installed)
          permissions: {
            admin: false, // No admin permission
            push: true,
            pull: true
          }
        }
      });

      const settings = { allow_squash_merge: true };
      const result = await updateRepositorySettings(mockOctokit, 'owner/repo', settings, false, null, null, null, true); // dry-run

      expect(result.success).toBe(true);
      expect(result.dryRun).toBe(true);
      expect(result.changes.length).toBe(1); // Should show what would change
      expect(mockOctokit.rest.repos.update).not.toHaveBeenCalled();
    });

    test('should not make update API calls in dry-run mode', async () => {
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          allow_squash_merge: false,
          permissions: { admin: true, push: true, pull: true }
        }
      });
      mockOctokit.rest.repos.getAllTopics.mockResolvedValue({
        data: { names: [] }
      });
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Not found'), { status: 404 })
      );
      // Mock immutable releases GET request (404 = not enabled)
      mockOctokit.request.mockImplementation(method => {
        if (method.includes('GET /repos/{owner}/{repo}/immutable-releases')) {
          const error = new Error('Not Found');
          error.status = 404;
          return Promise.reject(error);
        }
        return Promise.reject(new Error('Unexpected request'));
      });

      const settings = { allow_squash_merge: true };
      const topics = ['javascript', 'test'];

      const result = await updateRepositorySettings(
        mockOctokit,
        'owner/repo',
        settings,
        true,
        true,
        topics,
        null,
        true
      );

      expect(result.success).toBe(true);
      expect(result.dryRun).toBe(true);
      expect(result.topicsWouldUpdate).toBe(true);
      expect(result.codeScanningWouldEnable).toBe(true);
      expect(result.immutableReleasesWouldUpdate).toBe(true);
      expect(mockOctokit.rest.repos.get).toHaveBeenCalled(); // Should fetch current state
      expect(mockOctokit.rest.repos.update).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.replaceAllTopics).not.toHaveBeenCalled();
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).not.toHaveBeenCalled();
      // Verify immutable releases API was checked but not called for updates
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'GET /repos/{owner}/{repo}/immutable-releases',
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo'
        })
      );
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'PUT /repos/{owner}/{repo}/immutable-releases',
        expect.any(Object)
      );
    });
  });

  describe('Action execution', () => {
    const makeReadableRepoData = (overrides = {}) => ({
      archived: false,
      permissions: { admin: true, push: true, pull: true },
      allow_squash_merge: false,
      allow_merge_commit: true,
      allow_rebase_merge: true,
      delete_branch_on_merge: false,
      allow_auto_merge: false,
      allow_update_branch: false,
      ...overrides
    });

    const getResultsOutput = () => {
      const resultsCall = mockCore.setOutput.mock.calls.find(([name]) => name === 'results');
      return JSON.parse(resultsCall[1]);
    };

    test('should process repositories successfully', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'allow-squash-merge': 'true',
          'delete-branch-on-merge': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '0');
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledTimes(2);
    });

    test('should skip archived repositories during action execution', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get
        .mockResolvedValueOnce({
          data: {
            archived: true,
            permissions: { admin: true, push: true, pull: true }
          }
        })
        .mockResolvedValueOnce({
          data: {
            archived: false,
            permissions: { admin: true, push: true, pull: true },
            allow_squash_merge: false,
            allow_merge_commit: true,
            allow_rebase_merge: true,
            delete_branch_on_merge: false,
            allow_auto_merge: false,
            allow_update_branch: false
          }
        });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '0');
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledTimes(1);
      expect(mockCore.info).toHaveBeenCalledWith('⏭️ Skipping archived repository owner/repo1');
    });

    test('should handle partial failures', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('API Error'));

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '0');
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Failed to update'));
      expect(mockCore.setFailed).toHaveBeenCalledWith('1 repository failed to update');
    });

    test('should fail when no token provided', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': '',
          repositories: 'owner/repo1'
        };
        return inputs[name] || '';
      });

      await run();

      expect(mockCore.setFailed).toHaveBeenCalledWith('Action failed with error: github-token is required');
    });

    test('should fail when invalid enum value is provided for squash-merge-commit-title', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'squash-merge-commit-title': 'INVALID_VALUE'
        };
        return inputs[name] || '';
      });

      await run();

      expect(mockCore.setFailed).toHaveBeenCalledWith(
        expect.stringContaining(
          `Invalid value for 'squash-merge-commit-title': 'INVALID_VALUE'. Allowed values: PR_TITLE, COMMIT_OR_PR_TITLE`
        )
      );
    });

    test('should fail when no settings specified', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1'
        };
        return inputs[name] || '';
      });

      await run();

      expect(mockCore.setFailed).toHaveBeenCalledWith(
        'Action failed with error: At least one repository setting must be specified (or code-scanning must be true, or immutable-releases must be specified, or security settings must be specified, or topics must be provided, or labels or labels-file must be specified, or dependabot-yml must be specified, or gitignore must be specified, or rulesets-file must be specified, or actions-settings-file must be specified, or pull-request-template must be specified, or workflow-files must be specified, or file-sync-source with file-sync-target must be specified, or autolinks-file must be specified, or environments must be specified, or copilot-instructions-md must be specified, or codeowners must be specified, or package-json-file with package-json-sync-scripts or package-json-sync-engines must be specified)'
      );
    });

    test('should require both direct file-sync inputs', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'file-sync-source': './config/renovate.json'
        };
        return inputs[name] || '';
      });

      await run();

      expect(mockCore.setFailed).toHaveBeenCalledWith(
        'Action failed with error: file-sync-source and file-sync-target must be provided together'
      );
    });

    test('should sync one file from direct file-sync inputs', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'file-sync-source': './config/renovate.json',
          'file-sync-target': 'renovate.json'
        };
        return inputs[name] || '';
      });
      const file = { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => false, mode: 0o100644 };
      mockFs.lstatSync.mockReturnValue(file);
      mockFs.readFileSync.mockImplementation(filePath =>
        filePath === './config/renovate.json' ? Buffer.from('{"extends": []}\n') : ''
      );
      mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData({ default_branch: 'main' }) });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef.mockImplementation(({ ref }) => {
        if (ref === 'heads/file-sync') {
          const error = new Error('Not found');
          error.status = 404;
          return Promise.reject(error);
        }
        return Promise.resolve({ data: { object: { sha: 'base-commit' } } });
      });
      mockOctokit.rest.git.getCommit.mockResolvedValue({ data: { tree: { sha: 'base-tree' } } });
      mockOctokit.rest.git.getTree.mockResolvedValue({ data: { tree: [] } });
      mockOctokit.rest.git.createBlob.mockResolvedValue({ data: { sha: 'new-blob' } });
      mockOctokit.rest.git.createTree.mockResolvedValue({ data: { sha: 'new-tree' } });
      mockOctokit.rest.git.createCommit.mockResolvedValue({ data: { sha: 'new-commit' } });
      mockOctokit.rest.pulls.create.mockResolvedValue({ data: { number: 12, html_url: 'https://example.test/pr/12' } });

      await run();

      expect(mockOctokit.rest.pulls.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'chore: sync renovate.json', head: 'file-sync', base: 'main' })
      );
    });

    test('should skip global file sync when a repository override is invalid', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          'file-sync-source': './config/renovate.json',
          'file-sync-target': 'renovate.json'
        };
        return inputs[name] || '';
      });
      setMockFileContent('repos:\n  - repo: owner/repo1\n    file-sync: invalid');
      setMockYamlContent({
        repos: [
          {
            repo: 'owner/repo1',
            'file-sync': [{ name: 'Root template', source: './template', target: '.', delete: true }]
          }
        ]
      });
      mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData({ default_branch: 'main' }) });

      await run();

      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Invalid file-sync configuration for owner/repo1')
      );
      expect(mockOctokit.rest.pulls.list).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should allow topics as the only setting', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          topics: 'javascript,github-actions,automation'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.repos.replaceAllTopics.mockResolvedValue({});

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockOctokit.rest.repos.replaceAllTopics).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        names: ['javascript', 'github-actions', 'automation']
      });
    });

    test('should allow disabling wikis as the only setting', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          wiki: 'false'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        has_wiki: false
      });
    });

    test.each([true, false])('should allow projects=%s as the only setting', async projects => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          projects: String(projects)
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: makeReadableRepoData({ has_projects: !projects })
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).not.toHaveBeenCalled();
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledTimes(1);
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        has_projects: projects
      });
      expect(getResultsOutput()[0].changes).toEqual([{ setting: 'has_projects', from: !projects, to: projects }]);
    });

    test.each([true, false])('should preserve projects=%s when the input is unset', async projects => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          wiki: 'false'
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: makeReadableRepoData({ has_wiki: true, has_projects: projects })
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.getBooleanInput).not.toHaveBeenCalledWith('projects');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        has_wiki: false
      });
      expect(getResultsOutput()[0].changes).toEqual([{ setting: 'has_wiki', from: true, to: false }]);
    });

    test.each([true, false])('should not update unchanged projects=%s', async projects => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          projects: String(projects)
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: makeReadableRepoData({ has_projects: projects })
      });

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.update).not.toHaveBeenCalled();
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(getResultsOutput()[0].changes).toEqual([]);
    });

    test.each([true, false])('should preview projects=%s without updating in dry-run mode', async projects => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          projects: String(projects),
          'dry-run': 'true'
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: makeReadableRepoData({ has_projects: !projects })
      });

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.update).not.toHaveBeenCalled();
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(getResultsOutput()[0]).toEqual(
        expect.objectContaining({
          dryRun: true,
          changes: [{ setting: 'has_projects', from: !projects, to: projects }],
          subResults: [expect.objectContaining({ kind: 'settings', message: 'Would update settings: projects' })]
        })
      );
    });

    test('should allow CodeQL scanning as the only setting', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockResolvedValue({});

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        state: 'configured',
        query_suite: 'default'
      });
    });

    test('should count warning-only repositories separately from failures', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.codeScanning.updateDefaultSetup.mockRejectedValue(new Error('Advanced Security required'));

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Could not process CodeQL'));
    });

    test('should count nested sync helper failures as warnings', async () => {
      setMockFileContent('{invalid json', './ruleset.json');

      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'rulesets-file': './ruleset.json'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Failed to read or parse ruleset file at ./ruleset.json')
      );
    });

    test('should process newline-separated rulesets-file action input', async () => {
      setMockFileContent(
        JSON.stringify({
          name: 'branch-protection',
          target: 'branch',
          enforcement: 'active',
          rules: [{ type: 'deletion' }]
        }),
        './rulesets/branch.json'
      );
      setMockFileContent(
        JSON.stringify({
          name: 'tag-protection',
          target: 'tag',
          enforcement: 'active',
          rules: [{ type: 'deletion' }]
        }),
        './rulesets/tag.json'
      );

      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'rulesets-file': './rulesets/branch.json\n./rulesets/tag.json\n'
        };
        return inputs[name] || '';
      });

      mockOctokit.paginate.mockResolvedValue([]);
      mockOctokit.rest.repos.createRepoRuleset
        .mockResolvedValueOnce({ data: { id: 1 } })
        .mockResolvedValueOnce({ data: { id: 2 } });

      await run();

      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenCalledTimes(2);
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo1',
          name: 'branch-protection'
        })
      );
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo1',
          name: 'tag-protection'
        })
      );
    });

    test('should honor repo-specific delete-unmanaged-rulesets override', async () => {
      setMockFileContent(
        JSON.stringify({
          repos: [
            {
              repo: 'owner/repo1',
              'rulesets-file': './ruleset.json',
              'delete-unmanaged-rulesets': true
            }
          ]
        }),
        'repos.yml'
      );
      setMockYamlContent(
        {
          repos: [
            {
              repo: 'owner/repo1',
              'rulesets-file': './ruleset.json',
              'delete-unmanaged-rulesets': true
            }
          ]
        },
        JSON.stringify({
          repos: [
            {
              repo: 'owner/repo1',
              'rulesets-file': './ruleset.json',
              'delete-unmanaged-rulesets': true
            }
          ]
        })
      );
      setMockFileContent(
        JSON.stringify({
          name: 'ci',
          target: 'branch',
          enforcement: 'active',
          rules: [{ type: 'deletion' }]
        }),
        './ruleset.json'
      );

      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          'delete-unmanaged-rulesets': 'false'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: makeReadableRepoData()
      });
      mockOctokit.paginate.mockResolvedValue([
        { id: 123, name: 'ci' },
        { id: 456, name: 'obsolete' }
      ]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: {
          id: 123,
          name: 'ci',
          target: 'branch',
          enforcement: 'active',
          rules: [{ type: 'deletion' }]
        }
      });

      await run();

      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        ruleset_id: 456
      });
    });

    test('should separate clean, warning-only, and failed repositories in mixed runs', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2,owner/repo3',
          'allow-squash-merge': 'true',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('API Error'));
      mockOctokit.rest.codeScanning.updateDefaultSetup
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('Advanced Security required'));

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
    });

    test('should count a repository with multiple warnings only once', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'code-scanning': 'true',
          'secret-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('Secret scanning not available'));
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockRejectedValue(new Error('Advanced Security required'));

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Could not process CodeQL'));
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Could not process secret scanning'));
    });

    test('should count multiple warning-only repositories', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.codeScanning.updateDefaultSetup
        .mockRejectedValueOnce(new Error('Advanced Security required'))
        .mockRejectedValueOnce(new Error('Advanced Security required'));

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '2');
    });

    test('should handle archived and warning-only repositories in the same run', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get
        .mockResolvedValueOnce({
          data: {
            archived: true,
            permissions: { admin: true, push: true, pull: true }
          }
        })
        .mockResolvedValueOnce({
          data: {
            archived: false,
            permissions: { admin: true, push: true, pull: true },
            allow_squash_merge: false,
            allow_merge_commit: true,
            allow_rebase_merge: true,
            delete_branch_on_merge: false,
            allow_auto_merge: false,
            allow_update_branch: false
          }
        });
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockRejectedValueOnce(new Error('Advanced Security required'));

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
    });

    test('should include hasWarnings in results output for warning-only and clean repositories', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.codeScanning.updateDefaultSetup
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('Advanced Security required'));

      await run();

      const resultsCall = mockCore.setOutput.mock.calls.find(([name]) => name === 'results');
      const results = JSON.parse(resultsCall[1]);

      expect(results).toHaveLength(2);
      expect(results[0].repository).toBe('owner/repo1');
      expect(results[0].hasWarnings).toBe(false);
      expect(results[1].repository).toBe('owner/repo2');
      expect(results[1].hasWarnings).toBe(true);
      expect(results[1].codeScanningWarning).toContain('Could not process CodeQL');
    });

    test('should include subResults with correct shape and preserve legacy properties', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      // Settings change succeeds, CodeQL fails with warning
      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockResolvedValue({
        data: { state: 'not-configured' }
      });
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockRejectedValue(new Error('Advanced Security required'));

      await run();

      const resultsCall = mockCore.setOutput.mock.calls.find(([name]) => name === 'results');
      const results = JSON.parse(resultsCall[1]);
      const result = results[0];

      // Verify subResults array exists with correct entries
      expect(result.subResults).toBeDefined();
      expect(Array.isArray(result.subResults)).toBe(true);

      // Should have a CHANGED sub-result for settings
      const settingsSubResult = result.subResults.find(s => s.kind === 'settings');
      expect(settingsSubResult).toBeDefined();
      expect(settingsSubResult.status).toBe('changed');
      expect(settingsSubResult.message).toContain('settings');

      // Should have a WARNING sub-result for code-scanning
      const codeScanningSubResult = result.subResults.find(s => s.kind === 'code-scanning');
      expect(codeScanningSubResult).toBeDefined();
      expect(codeScanningSubResult.status).toBe('warning');
      expect(codeScanningSubResult.message).toContain('CodeQL');

      // Verify legacy properties are still present for backward compat
      expect(result.changes).toBeDefined();
      expect(result.changes.length).toBeGreaterThan(0);
      expect(result.codeScanningWarning).toContain('Could not process CodeQL');
      expect(result.hasWarnings).toBe(true);
    });

    for (const warningCase of [
      {
        name: 'topics',
        inputs: {
          topics: 'topic1,topic2'
        },
        setupMocks: () => {
          mockOctokit.rest.repos.getAllTopics.mockRejectedValue(new Error('Topics unavailable'));
        },
        warningText: 'Could not process topics'
      },
      {
        name: 'immutable releases',
        inputs: {
          'immutable-releases': 'true'
        },
        setupMocks: () => {
          mockOctokit.request.mockRejectedValue(new Error('Immutable releases unavailable'));
        },
        warningText: 'Could not process immutable releases'
      },
      {
        name: 'secret scanning',
        inputs: {
          'secret-scanning': 'true'
        },
        setupMocks: () => {
          mockOctokit.rest.repos.update.mockRejectedValue(new Error('Secret scanning not available'));
        },
        warningText: 'Could not process secret scanning'
      },
      {
        name: 'secret scanning push protection',
        inputs: {
          'secret-scanning-push-protection': 'true'
        },
        setupMocks: () => {
          mockOctokit.rest.repos.update.mockRejectedValue(new Error('Push protection not available'));
        },
        warningText: 'Could not process secret scanning push protection'
      },
      {
        name: 'Dependabot alerts',
        inputs: {
          'dependabot-alerts': 'true'
        },
        setupMocks: () => {
          mockOctokit.request.mockRejectedValue(new Error('Dependabot alerts unavailable'));
        },
        warningText: 'Could not process Dependabot alerts'
      },
      {
        name: 'Dependabot security updates',
        inputs: {
          'dependabot-security-updates': 'true'
        },
        setupMocks: () => {
          mockOctokit.request.mockRejectedValue(new Error('Dependabot security updates unavailable'));
        },
        warningText: 'Could not process Dependabot security updates'
      }
    ]) {
      test(`should mark hasWarnings for ${warningCase.name} warnings`, async () => {
        mockCore.getInput.mockImplementation(name => {
          const inputs = {
            'github-token': 'test-token',
            repositories: 'owner/repo1',
            ...warningCase.inputs
          };
          return inputs[name] || '';
        });

        mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData() });
        mockOctokit.rest.repos.update.mockResolvedValue({});
        mockOctokit.rest.repos.getAllTopics.mockResolvedValue({ data: { names: [] } });
        mockOctokit.rest.codeScanning.updateDefaultSetup.mockResolvedValue({});
        mockOctokit.request.mockResolvedValue({});
        warningCase.setupMocks();

        await run();

        expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
        expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
        expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
        expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining(warningCase.warningText));

        const results = getResultsOutput();
        expect(results[0].hasWarnings).toBe(true);
      });
    }

    for (const warningCase of [
      {
        name: 'dependabot.yml sync',
        inputs: {
          'allow-squash-merge': 'true',
          'dependabot-yml': './dependabot.yml'
        },
        setupMocks: () => {
          setMockFileContent('version: 2\nupdates: []', './dependabot.yml');
          mockOctokit.rest.repos.get
            .mockResolvedValueOnce({ data: makeReadableRepoData() })
            .mockRejectedValueOnce(new Error('Repo fetch failed'));
        },
        warningText: 'Failed to sync dependabot.yml: Repo fetch failed'
      },
      {
        name: '.gitignore sync',
        inputs: {
          'allow-squash-merge': 'true',
          gitignore: './source.gitignore'
        },
        setupMocks: () => {
          setMockFileContent('node_modules/\n', './source.gitignore');
          mockOctokit.rest.repos.get
            .mockResolvedValueOnce({ data: makeReadableRepoData() })
            .mockRejectedValueOnce(new Error('Repo fetch failed'));
        },
        warningText: 'Failed to sync .gitignore: Repo fetch failed'
      },
      {
        name: 'pull request template sync',
        inputs: {
          'allow-squash-merge': 'true',
          'pull-request-template': './pull_request_template.md'
        },
        setupMocks: () => {
          setMockFileContent('## Description', './pull_request_template.md');
          mockOctokit.rest.repos.get
            .mockResolvedValueOnce({ data: makeReadableRepoData() })
            .mockRejectedValueOnce(new Error('Repo fetch failed'));
        },
        warningText: 'Failed to sync pull request template: Repo fetch failed'
      },
      {
        name: 'workflow files sync',
        inputs: {
          'allow-squash-merge': 'true',
          'workflow-files': './ci.yml'
        },
        setupMocks: () => {
          setMockFileContent('name: CI\non: push', './ci.yml');
          mockOctokit.rest.repos.get
            .mockResolvedValueOnce({ data: makeReadableRepoData() })
            .mockRejectedValueOnce(new Error('Repo fetch failed'));
        },
        warningText: 'Failed to sync workflow files: Repo fetch failed'
      },
      {
        name: 'autolinks sync',
        inputs: {
          'allow-squash-merge': 'true',
          'autolinks-file': './autolinks.json'
        },
        setupMocks: () => {
          setMockFileContent('{invalid json', './autolinks.json');
        },
        warningText: 'Failed to read or parse autolinks file at ./autolinks.json'
      },
      {
        name: 'copilot instructions sync',
        inputs: {
          'allow-squash-merge': 'true',
          'copilot-instructions-md': './copilot-instructions.md'
        },
        setupMocks: () => {
          setMockFileContent('# Instructions', './copilot-instructions.md');
          mockOctokit.rest.repos.get
            .mockResolvedValueOnce({ data: makeReadableRepoData() })
            .mockRejectedValueOnce(new Error('Repo fetch failed'));
        },
        warningText: 'Failed to sync copilot-instructions.md: Repo fetch failed'
      },
      {
        name: 'CODEOWNERS sync',
        inputs: {
          'allow-squash-merge': 'true',
          codeowners: './CODEOWNERS',
          'codeowners-target-path': 'invalid/path'
        },
        setupMocks: () => {},
        warningText: 'Invalid CODEOWNERS target path: invalid/path'
      },
      {
        name: 'package.json sync',
        inputs: {
          'allow-squash-merge': 'true',
          'package-json-file': './package-source.json',
          'package-json-sync-scripts': 'true'
        },
        setupMocks: () => {
          setMockFileContent('{invalid json', './package-source.json');
        },
        warningText: 'Failed to read or parse package.json file at ./package-source.json'
      }
    ]) {
      test(`should mark hasWarnings for ${warningCase.name} warnings`, async () => {
        mockCore.getInput.mockImplementation(name => {
          const inputs = {
            'github-token': 'test-token',
            repositories: 'owner/repo1',
            ...warningCase.inputs
          };
          return inputs[name] || '';
        });

        mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData() });
        mockOctokit.rest.repos.update.mockResolvedValue({});
        mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
        mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
        mockOctokit.request.mockResolvedValue({});
        warningCase.setupMocks();

        await run();

        expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
        expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
        expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
        expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining(warningCase.warningText));

        const results = getResultsOutput();
        expect(results[0].hasWarnings).toBe(true);
      });
    }

    test('should allow code-scanning false as a valid setting (no change when already not configured)', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'false'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      // getDefaultSetup throws = not-configured, desired = not-configured, so no change
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Not found'), { status: 404 })
      );

      await run();

      // code-scanning: false is a valid setting (doesn't fail with "no settings specified")
      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      // Already not configured, so no update API call needed
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).not.toHaveBeenCalled();
    });

    test('should disable CodeQL scanning when code-scanning is false and currently configured', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'false'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockResolvedValue({
        data: { state: 'configured' }
      });
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockResolvedValue({});

      await run();

      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        state: 'not-configured',
        query_suite: 'default'
      });
    });

    test('should detect code-scanning change in dry-run when changing from true to false', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'false',
          'dry-run': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockResolvedValue({
        data: { state: 'configured' }
      });

      await run();

      // Should detect the change in dry-run mode
      expect(mockCore.info).toHaveBeenCalledWith(expect.stringContaining('Would disable CodeQL scanning'));
      // Should NOT actually call the update API in dry-run
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).not.toHaveBeenCalled();
    });

    test('should show deprecation warning when using old enable-default-code-scanning input', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'enable-default-code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Not found'), { status: 404 })
      );
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockResolvedValue({});

      await run();

      expect(mockCore.warning).toHaveBeenCalledWith(
        'The "enable-default-code-scanning" input is deprecated. Please use "code-scanning" instead.'
      );
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        state: 'configured',
        query_suite: 'default'
      });
    });

    test('should show deprecation warning when both old and new code-scanning inputs are provided', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'false',
          'enable-default-code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      // New input takes precedence (false), and repo is not configured, so no change
      mockOctokit.rest.codeScanning.getDefaultSetup.mockRejectedValue(
        Object.assign(new Error('Not found'), { status: 404 })
      );

      await run();

      // Should warn about deprecated input
      expect(mockCore.warning).toHaveBeenCalledWith(
        'The "enable-default-code-scanning" input is deprecated. Please use "code-scanning" instead.'
      );
      // New input takes precedence (false means disable), but repo is already not-configured so no update needed
      expect(mockOctokit.rest.codeScanning.updateDefaultSetup).not.toHaveBeenCalled();
    });

    test('should not show deprecation warning when only new code-scanning input is used', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockResolvedValue({});

      await run();

      // Should not warn about deprecated input
      expect(mockCore.warning).not.toHaveBeenCalledWith(
        'The "enable-default-code-scanning" input is deprecated. Please use "code-scanning" instead.'
      );
    });

    test('should allow immutable releases as the only setting', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'immutable-releases': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.request.mockRejectedValueOnce({ status: 404 }); // GET returns 404 (not enabled)
      mockOctokit.request.mockResolvedValueOnce({}); // PUT to enable

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/immutable-releases', {
        owner: 'owner',
        repo: 'repo1'
      });
    });

    test('should create summary table', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'summary-heading': 'Bulk Repository Settings Update Results'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.summary.addHeading).toHaveBeenCalledWith('Bulk Repository Settings Update Results');
      expect(mockCore.summary.addTable).toHaveBeenCalled();
      expect(mockCore.summary.write).toHaveBeenCalled();
    });

    test('should use custom summary heading when provided', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'summary-heading': 'Private custom property selection results'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.summary.addHeading).toHaveBeenCalledWith('Private custom property selection results');
    });

    test('should skip job summary when write-job-summary is false', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'write-job-summary': 'false'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.summary.addHeading).not.toHaveBeenCalled();
      expect(mockCore.summary.addTable).not.toHaveBeenCalled();
      expect(mockCore.summary.write).not.toHaveBeenCalled();
      expect(mockCore.info).toHaveBeenCalledWith('Job summary writing is disabled (write-job-summary: false)');
    });

    test('should include specific changes in summary table when settings change', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'delete-branch-on-merge': 'true'
        };
        return inputs[name] || '';
      });

      // Mock repo with different current settings to trigger changes
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: false, // Different from input
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false, // Different from input
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      // Verify the summary table was called with changes details
      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      // Find the row for repo1 and check it has change details
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('settings:');
    });

    test('should include topics changes in summary table', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          topics: 'new-topic,another-topic'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getAllTopics.mockResolvedValue({
        data: { names: ['old-topic'] }
      });
      mockOctokit.rest.repos.replaceAllTopics.mockResolvedValue({});

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('topics:');
    });

    test('should include CodeQL scanning changes in summary table', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.codeScanning.getDefaultSetup.mockResolvedValue({
        data: { state: 'not-configured' }
      });
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockResolvedValue({});

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('CodeQL');
    });

    test('should show Warning status in summary table', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.codeScanning.getDefaultSetup.mockResolvedValue({
        data: { state: 'not-configured' }
      });
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockRejectedValue(
        new Error('Advanced Security must be enabled')
      );

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');

      expect(repoRow).toBeDefined();
      expect(repoRow[1]).toBe('\u26A0\uFE0F Warning');
      expect(repoRow[2]).toContain('CodeQL scanning produced a warning');
    });

    test('should show warning details with dedup filtering in summary table', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'code-scanning': 'true',
          'secret-scanning': 'true',
          'secret-scanning-push-protection': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false,
          security_and_analysis: {
            secret_scanning: { status: 'disabled' },
            secret_scanning_push_protection: { status: 'disabled' }
          }
        }
      });
      mockOctokit.rest.codeScanning.getDefaultSetup.mockResolvedValue({
        data: { state: 'not-configured' }
      });
      // CodeQL fails
      mockOctokit.rest.codeScanning.updateDefaultSetup.mockRejectedValue(
        new Error('Advanced Security must be enabled')
      );
      // Secret scanning succeeds
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');

      expect(repoRow[1]).toBe('\u26A0\uFE0F Warning');
      // CodeQL should show as warning
      expect(repoRow[2]).toContain('CodeQL scanning produced a warning');
      // Secret scanning succeeded — should show as a change, not duplicated
      expect(repoRow[2]).toContain('secret scanning');
      expect(repoRow[2]).not.toContain('Secret scanning produced a warning');
    });

    test('should cascade secret scanning unavailable warning to push protection', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'secret-scanning': 'true',
          'secret-scanning-push-protection': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false,
          security_and_analysis: {
            secret_scanning: { status: 'disabled' },
            secret_scanning_push_protection: { status: 'disabled' }
          }
        }
      });
      // Secret scanning fails with "not available" (403)
      const secretScanningError = new Error('Secret scanning is not available for this repository.');
      secretScanningError.status = 403;
      mockOctokit.rest.repos.update.mockRejectedValue(secretScanningError);

      await run();

      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');

      expect(repoRow[1]).toBe('\u26A0\uFE0F Warning');
      expect(repoRow[2]).toContain('Secret scanning produced a warning');
      expect(repoRow[2]).toContain('Secret scanning push protection produced a warning');
    });

    test('should include immutable releases changes in summary table', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'immutable-releases': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      // Mock immutable releases as not enabled
      mockOctokit.request.mockRejectedValue({ status: 404 });
      mockOctokit.request.mockResolvedValueOnce({ data: { enabled: false } });
      mockOctokit.request.mockResolvedValueOnce({});

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('immutable releases');
    });

    test('should show dry-run specific messages in summary table', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'dry-run': 'true',
          'summary-heading': 'Bulk Repository Settings Update Results'
        };
        return inputs[name] || '';
      });

      // Mock repo with different current settings to trigger changes
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: false, // Different from input
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      await run();

      expect(mockCore.summary.addHeading).toHaveBeenCalledWith('Bulk Repository Settings Update Results (DRY-RUN)');
      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('Would update');
    });

    test('should append dry-run suffix to custom summary heading', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true',
          'dry-run': 'true',
          'summary-heading': 'Private custom property selection results'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          name: 'repo1',
          full_name: 'owner/repo1',
          archived: false,
          permissions: { admin: true },
          allow_squash_merge: false,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      await run();

      expect(mockCore.summary.addHeading).toHaveBeenCalledWith('Private custom property selection results (DRY-RUN)');
    });

    test('should process repo-specific settings overrides from YAML', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      setMockFileContent('repos:\n  - repo: owner/repo1\n    allow-squash-merge: false');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'allow-squash-merge': false }, { repo: 'owner/repo2' }]
      });

      // repo1: current allow_squash_merge=true, want false -> update
      // repo2: current allow_squash_merge=false, want true (global) -> update
      mockOctokit.rest.repos.get
        .mockResolvedValueOnce({
          data: {
            default_branch: 'main',
            permissions: { admin: true },
            allow_squash_merge: true, // different from override (false)
            allow_merge_commit: true,
            allow_rebase_merge: true,
            delete_branch_on_merge: false,
            allow_auto_merge: false,
            allow_update_branch: false
          }
        })
        .mockResolvedValueOnce({
          data: {
            default_branch: 'main',
            permissions: { admin: true },
            allow_squash_merge: false, // different from global (true)
            allow_merge_commit: true,
            allow_rebase_merge: true,
            delete_branch_on_merge: false,
            allow_auto_merge: false,
            allow_update_branch: false
          }
        });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      // repo1 should use override (false), repo2 should use global (true)
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledTimes(2);
      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '2');
    });

    test.each([
      ['actions-default-workflow-permissions', 'read', 'default_workflow_permissions', 'write', 'read'],
      ['actions-can-approve-pull-request-reviews', 'false', 'can_approve_pull_request_reviews', true, false]
    ])('should sync %s as the only global setting', async (input, value, field, current, desired) => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = { 'github-token': 'test-token', repositories: 'owner/repo1', [input]: value };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData() });
      mockOctokit.request.mockResolvedValue({ data: { [field]: current } });

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).not.toHaveBeenCalled();
      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/actions/permissions/workflow', {
        owner: 'owner',
        repo: 'repo1',
        [field]: desired
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
    });

    test('should report workflow permission update failures as repository warnings', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-can-approve-pull-request-reviews': 'false'
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData() });
      mockOctokit.request.mockImplementation(route => {
        if (route.startsWith('GET ')) {
          return { data: { can_approve_pull_request_reviews: true } };
        }
        throw Object.assign(new Error('Forbidden'), { status: 403 });
      });

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Failed to sync workflow permissions'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
    });

    test.each([
      [{ 'actions-default-workflow-permissions': 'read' }, { 'actions-can-approve-pull-request-reviews': false }],
      [{ 'actions-can-approve-pull-request-reviews': 'false' }, { 'actions-default-workflow-permissions': 'read' }]
    ])('should sync workflow permissions from inputs and repo-specific configuration', async (inputs, repoSettings) => {
      mockCore.getInput.mockImplementation(name => {
        const values = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          ...inputs
        };
        return values[name] || '';
      });

      setMockFileContent('repos:\n  - repo: owner/repo1');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', ...repoSettings }]
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true
        }
      });
      mockOctokit.request.mockResolvedValue({
        data: { default_workflow_permissions: 'write', can_approve_pull_request_reviews: true }
      });

      await run();

      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/actions/permissions/workflow', {
        owner: 'owner',
        repo: 'repo1',
        default_workflow_permissions: 'read',
        can_approve_pull_request_reviews: false
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
    });

    test.each([true, false])('should sync SHA pinning=%s as the only global setting', async required => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-sha-pinning-required': String(required)
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData() });
      mockOctokit.request.mockResolvedValue({
        data: { enabled: true, allowed_actions: 'all', sha_pinning_required: !required }
      });

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).not.toHaveBeenCalled();
      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/actions/permissions', {
        owner: 'owner',
        repo: 'repo1',
        enabled: true,
        allowed_actions: 'all',
        sha_pinning_required: required
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
    });

    test('should sync SHA pinning and workflow permissions together', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-sha-pinning-required': 'true',
          'actions-default-workflow-permissions': 'read',
          'actions-can-approve-pull-request-reviews': 'false'
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData() });
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/actions/permissions/workflow') {
          return { data: { default_workflow_permissions: 'write', can_approve_pull_request_reviews: true } };
        }
        if (route === 'GET /repos/{owner}/{repo}/actions/permissions') {
          return { data: { enabled: true, allowed_actions: 'all', sha_pinning_required: false } };
        }
        return {};
      });

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).not.toHaveBeenCalled();
      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/actions/permissions/workflow', {
        owner: 'owner',
        repo: 'repo1',
        default_workflow_permissions: 'read',
        can_approve_pull_request_reviews: false
      });
      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/actions/permissions', {
        owner: 'owner',
        repo: 'repo1',
        enabled: true,
        allowed_actions: 'all',
        sha_pinning_required: true
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
    });

    test('should report SHA pinning update failures as repository warnings', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'actions-sha-pinning-required': 'true'
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({ data: makeReadableRepoData() });
      mockOctokit.request.mockImplementation(route => {
        if (route.startsWith('GET ')) {
          return { data: { enabled: true, sha_pinning_required: false } };
        }
        throw Object.assign(new Error('Forbidden'), { status: 403 });
      });

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Failed to sync SHA pinning'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
    });

    test('should sync SHA pinning for actions from repo-specific configuration', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml'
        };
        return inputs[name] || '';
      });

      setMockFileContent('repos:\n  - repo: owner/repo1\n    actions-sha-pinning-required: true');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'actions-sha-pinning-required': true }]
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true
        }
      });
      mockOctokit.request.mockResolvedValue({
        data: { enabled: true, allowed_actions: 'all', sha_pinning_required: false }
      });

      await run();

      expect(mockOctokit.request).toHaveBeenCalledWith('PUT /repos/{owner}/{repo}/actions/permissions', {
        owner: 'owner',
        repo: 'repo1',
        enabled: true,
        allowed_actions: 'all',
        sha_pinning_required: true
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
    });

    test('should map repo-specific wiki configuration to the GitHub API field', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml'
        };
        return inputs[name] || '';
      });

      setMockFileContent('repos:\n  - repo: owner/repo1\n    wiki: false');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', wiki: false }]
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false,
          has_wiki: true
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        has_wiki: false
      });
      expect(mockCore.info).toHaveBeenCalledWith('     wiki: true → false');
    });

    test('should map repo-specific projects configuration to the GitHub API field', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml'
        };
        return inputs[name] || '';
      });

      setMockFileContent('repos:\n  - repo: owner/repo1\n    projects: false');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', projects: false }]
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false,
          has_projects: true
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        has_projects: false
      });
      expect(mockCore.info).toHaveBeenCalledWith('     projects: true → false');
    });

    test.each([true, false])('should honor repo-specific projects=%s over the global default', async projects => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          projects: String(!projects)
        };
        return inputs[name] || '';
      });
      setMockFileContent(`repos:\n  - repo: owner/repo1\n    projects: ${projects}\n  - repo: owner/repo2`);
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', projects }, { repo: 'owner/repo2' }]
      });
      mockOctokit.rest.repos.get
        .mockResolvedValueOnce({ data: makeReadableRepoData({ has_projects: !projects }) })
        .mockResolvedValueOnce({ data: makeReadableRepoData({ has_projects: projects }) });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).not.toHaveBeenCalled();
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledTimes(2);
      expect(mockOctokit.rest.repos.update).toHaveBeenNthCalledWith(1, {
        owner: 'owner',
        repo: 'repo1',
        has_projects: projects
      });
      expect(mockOctokit.rest.repos.update).toHaveBeenNthCalledWith(2, {
        owner: 'owner',
        repo: 'repo2',
        has_projects: !projects
      });
    });

    test.each([true, false])(
      'should apply projects=%s from later rules and inherit global defaults',
      async projects => {
        mockCore.getInput.mockImplementation(name => {
          const inputs = {
            'github-token': 'test-token',
            'repositories-file': 'settings-config.yml',
            projects: String(projects)
          };
          return inputs[name] || '';
        });
        setMockFileContent(`owner: owner
rules:
  - selector:
      repos: [repo1, repo2]
    settings:
      projects: ${!projects}
  - selector:
      repos: [repo1]
    settings:
      projects: ${projects}
  - selector:
      repos: [repo3]`);
        setMockYamlContent({
          owner: 'owner',
          rules: [
            { selector: { repos: ['repo1', 'repo2'] }, settings: { projects: !projects } },
            { selector: { repos: ['repo1'] }, settings: { projects } },
            { selector: { repos: ['repo3'] } }
          ]
        });
        mockOctokit.rest.repos.get
          .mockResolvedValueOnce({ data: makeReadableRepoData({ has_projects: !projects }) })
          .mockResolvedValueOnce({ data: makeReadableRepoData({ has_projects: projects }) })
          .mockResolvedValueOnce({ data: makeReadableRepoData({ has_projects: !projects }) });
        mockOctokit.rest.repos.update.mockResolvedValue({});

        await run();

        expect(mockCore.setFailed).not.toHaveBeenCalled();
        expect(mockCore.warning).not.toHaveBeenCalled();
        expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '3');
        expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
        expect(mockOctokit.rest.repos.update).toHaveBeenCalledTimes(3);
        expect(mockOctokit.rest.repos.update).toHaveBeenNthCalledWith(1, {
          owner: 'owner',
          repo: 'repo1',
          has_projects: projects
        });
        expect(mockOctokit.rest.repos.update).toHaveBeenNthCalledWith(2, {
          owner: 'owner',
          repo: 'repo2',
          has_projects: !projects
        });
        expect(mockOctokit.rest.repos.update).toHaveBeenNthCalledWith(3, {
          owner: 'owner',
          repo: 'repo3',
          has_projects: projects
        });
      }
    );

    test('should warn and use global default for invalid enum config in YAML', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          'allow-squash-merge': 'true',
          'squash-merge-commit-title': 'PR_TITLE'
        };
        return inputs[name] || '';
      });

      setMockFileContent('repos:\n  - repo: owner/repo1\n    squash-merge-commit-title: INVALID_VALUE');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'squash-merge-commit-title': 'INVALID_VALUE' }]
      });

      mockOctokit.rest.repos.get.mockResolvedValueOnce({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: false,
          squash_merge_commit_title: 'COMMIT_OR_PR_TITLE',
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      // Should warn about invalid enum value
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining(`Invalid value for 'squash-merge-commit-title'`)
      );
      // Should still process the repo using global default (PR_TITLE)
      expect(mockOctokit.rest.repos.update).toHaveBeenCalledWith(
        expect.objectContaining({
          squash_merge_commit_title: 'PR_TITLE'
        })
      );
    });

    test('should process repo-specific topics as string', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          topics: 'global-topic'
        };
        return inputs[name] || '';
      });

      setMockFileContent('repos:\n  - repo: owner/repo1\n    topics: repo-topic1,repo-topic2');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', topics: 'repo-topic1,repo-topic2' }]
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getAllTopics.mockResolvedValue({ data: { names: [] } });
      mockOctokit.rest.repos.replaceAllTopics.mockResolvedValue({});

      await run();

      expect(mockOctokit.rest.repos.replaceAllTopics).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        names: ['repo-topic1', 'repo-topic2']
      });
    });

    test('should process repo-specific topics as array', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          topics: 'global-topic'
        };
        return inputs[name] || '';
      });

      setMockFileContent('repos:\n  - repo: owner/repo1\n    topics:\n      - topic1\n      - topic2');
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', topics: ['topic1', 'topic2'] }]
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getAllTopics.mockResolvedValue({ data: { names: [] } });
      mockOctokit.rest.repos.replaceAllTopics.mockResolvedValue({});

      await run();

      expect(mockOctokit.rest.repos.replaceAllTopics).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo1',
        names: ['topic1', 'topic2']
      });
    });

    test('should process repo-specific workflow-files as string', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          'workflow-files': 'global.yml'
        };
        return inputs[name] || '';
      });

      mockFs.readFileSync.mockImplementation((filePath, _encoding) => {
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) {
          return mockActionYmlContent;
        }
        if (filePath === 'repos.yml') {
          return 'repos:\n  - repo: owner/repo1\n    workflow-files: repo-workflow.yml';
        }
        return 'name: Test Workflow';
      });
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'workflow-files': 'repo-workflow.yml' }]
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 1, html_url: 'https://github.com/owner/repo1/pull/1' }
      });

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
    });

    test('should process repo-specific workflow-files as newline-separated string', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml'
        };
        return inputs[name] || '';
      });

      mockFs.readFileSync.mockImplementation((filePath, _encoding) => {
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) {
          return mockActionYmlContent;
        }
        if (filePath === 'repos.yml') {
          return 'repos:\n  - repo: owner/repo1\n    workflow-files: |\n      ci.yml\n      release.yml';
        }
        return 'name: Test Workflow';
      });
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'workflow-files': 'ci.yml\nrelease.yml\n' }]
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 1, html_url: 'https://github.com/owner/repo1/pull/1' }
      });

      await run();

      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledTimes(2);
    });

    test('should process repo-specific workflow-files as array', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'repositories-file': 'repos.yml',
          'workflow-files': 'global.yml'
        };
        return inputs[name] || '';
      });

      mockFs.readFileSync.mockImplementation((filePath, _encoding) => {
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) {
          return mockActionYmlContent;
        }
        if (filePath === 'repos.yml') {
          return 'repos:\n  - repo: owner/repo1\n    workflow-files:\n      - file1.yml\n      - file2.yml';
        }
        return 'name: Test Workflow';
      });
      setMockYamlContent({
        repos: [{ repo: 'owner/repo1', 'workflow-files': ['file1.yml', 'file2.yml'] }]
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 1, html_url: 'https://github.com/owner/repo1/pull/1' }
      });

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
    });

    test('should handle summary table with dependabot sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'dependabot-yml': 'dependabot.yml'
        };
        return inputs[name] || '';
      });

      setMockFileContent('version: 2\nupdates: []');
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      // First call checks for existing branch (404), second call gets default branch SHA
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 42, html_url: 'https://github.com/owner/repo1/pull/42' }
      });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('dependabot.yml');
    });

    test('should handle summary table with gitignore sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          gitignore: '.gitignore'
        };
        return inputs[name] || '';
      });

      setMockFileContent('node_modules/\n.env');
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 43, html_url: 'https://github.com/owner/repo1/pull/43' }
      });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('.gitignore');
    });

    test('should handle summary table with ruleset sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'rulesets-file': 'ruleset.json'
        };
        return inputs[name] || '';
      });

      mockFs.readFileSync.mockReturnValue(
        JSON.stringify({ name: 'test-ruleset', target: 'branch', enforcement: 'active', rules: [] })
      );
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.paginate.mockResolvedValue([]);
      mockOctokit.rest.repos.createRepoRuleset.mockResolvedValue({ data: { id: 1 } });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('rulesets:');
    });

    test('should handle summary table with workflow files sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'workflow-files': 'ci.yml'
        };
        return inputs[name] || '';
      });

      setMockFileContent('name: CI\non: push');
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 44, html_url: 'https://github.com/owner/repo1/pull/44' }
      });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('workflow');
    });

    test('should handle summary table with autolinks sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'autolinks-file': 'autolinks.json'
        };
        return inputs[name] || '';
      });

      mockFs.readFileSync.mockReturnValue(
        JSON.stringify({ autolinks: [{ key_prefix: 'JIRA-', url_template: 'https://jira.example.com/browse/<num>' }] })
      );
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: [] });
      mockOctokit.rest.repos.createAutolink.mockResolvedValue({});

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('autolink');
    });

    test('should handle summary table with copilot instructions sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'copilot-instructions-md': 'copilot-instructions.md'
        };
        return inputs[name] || '';
      });

      setMockFileContent('# Copilot Instructions\n\nBe helpful.');
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 45, html_url: 'https://github.com/owner/repo1/pull/45' }
      });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('copilot-instructions');
    });

    test('should handle summary table with codeowners sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          codeowners: 'CODEOWNERS'
        };
        return inputs[name] || '';
      });

      setMockFileContent('# CODEOWNERS\n* @owner/team');
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 46, html_url: 'https://github.com/owner/repo1/pull/46' }
      });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('CODEOWNERS');
      expect(repoRow[2]).toContain('<a href="https://github.com/owner/repo1/pull/46">PR #46</a>');
    });

    test('should handle summary table with package.json sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'package-json-sync-scripts': 'true',
          'package-json-file': 'package.json'
        };
        return inputs[name] || '';
      });

      mockFs.readFileSync.mockReturnValue(
        JSON.stringify({
          name: 'source-repo',
          scripts: { test: 'jest', build: 'tsc' }
        })
      );
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          content: Buffer.from(
            JSON.stringify({
              name: 'target-repo',
              scripts: { test: 'mocha' }
            })
          ).toString('base64'),
          sha: 'target123'
        }
      });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 47, html_url: 'https://github.com/owner/repo1/pull/47' }
      });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('package.json');
    });

    test('should handle summary table with PR template sync changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'pull-request-template': 'pr-template.md'
        };
        return inputs[name] || '';
      });

      setMockFileContent('## Description\n\nPlease describe your changes.');
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });
      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 46, html_url: 'https://github.com/owner/repo1/pull/46' }
      });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('PR template');
      expect(repoRow[2]).toContain('<a href="https://github.com/owner/repo1/pull/46">PR #46</a>');
    });

    test('should use custom GitHub API URL when provided', async () => {
      const customApiUrl = 'https://ghes.example.com/api/v3';

      // Import Octokit mock to verify constructor was called with correct params
      const { Octokit } = await import('@octokit/rest');

      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'github-api-url': customApiUrl,
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});
      mockOctokit.request.mockReset();
      mockOctokit.request.mockResolvedValue({});

      await run();

      expect(Octokit).toHaveBeenCalledWith({
        auth: 'test-token',
        baseUrl: customApiUrl
      });
      expect(mockOctokit.request).toHaveBeenCalledWith('GET /meta', {
        headers: { 'x-github-api-version': LATEST_API_VERSION }
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
    });

    test('should default to https://api.github.com when no API URL provided', async () => {
      const { Octokit } = await import('@octokit/rest');

      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'github-api-url': '',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(Octokit).toHaveBeenCalledWith({
        auth: 'test-token',
        baseUrl: 'https://api.github.com'
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
    });

    test('should work with GHEC-DR (GHE) URL', async () => {
      const gheUrl = 'https://api.octocorp.ghe.com';
      const { Octokit } = await import('@octokit/rest');

      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          'github-api-url': gheUrl,
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(Octokit).toHaveBeenCalledWith({
        auth: 'test-token',
        baseUrl: gheUrl
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');
    });
  });

  describe('configureApiVersion', () => {
    const createClient = () => ({
      request: jest.fn().mockResolvedValue({}),
      hook: { before: jest.fn() }
    });
    const getAppliedVersion = client => {
      expect(client.hook.before).toHaveBeenCalledWith('request', expect.any(Function));
      const options = { headers: {} };
      client.hook.before.mock.calls[0][1](options);
      return options.headers['x-github-api-version'];
    };

    test.each(['https://api.github.com', 'https://api.octocorp.ghe.com', 'https://API.GitHub.com/'])(
      'should use latest version without probing for %s',
      async apiUrl => {
        const client = createClient();

        const version = await configureApiVersion(client, apiUrl);

        expect(version).toBe(LATEST_API_VERSION);
        expect(client.request).not.toHaveBeenCalled();
        expect(getAppliedVersion(client)).toBe(LATEST_API_VERSION);
      }
    );

    test('should use latest version on GHES when supported', async () => {
      const client = createClient();

      const version = await configureApiVersion(client, 'https://ghes.example.com/api/v3');

      expect(version).toBe(LATEST_API_VERSION);
      expect(client.request).toHaveBeenCalledTimes(1);
      expect(client.request).toHaveBeenCalledWith('GET /meta', {
        headers: { 'x-github-api-version': LATEST_API_VERSION }
      });
      expect(getAppliedVersion(client)).toBe(LATEST_API_VERSION);
    });

    test('should fall back on GHES when latest version returns 400', async () => {
      const client = createClient();
      client.request.mockRejectedValueOnce(Object.assign(new Error('not a supported version'), { status: 400 }));

      const version = await configureApiVersion(client, 'https://ghes.example.com/api/v3');

      expect(version).toBe(FALLBACK_API_VERSION);
      expect(client.request).toHaveBeenNthCalledWith(2, 'GET /meta', {
        headers: { 'x-github-api-version': FALLBACK_API_VERSION }
      });
      expect(mockCore.info).toHaveBeenCalledWith(expect.stringContaining(`using ${FALLBACK_API_VERSION}`));
      expect(getAppliedVersion(client)).toBe(FALLBACK_API_VERSION);
    });

    test('should rethrow non-400 probe errors without falling back', async () => {
      const client = createClient();
      client.request.mockRejectedValueOnce(Object.assign(new Error('Bad credentials'), { status: 401 }));

      await expect(configureApiVersion(client, 'https://ghes.example.com/api/v3')).rejects.toThrow('Bad credentials');
      expect(client.request).toHaveBeenCalledTimes(1);
      expect(client.hook.before).not.toHaveBeenCalled();
    });

    test('should throw when fallback version also fails', async () => {
      const client = createClient();
      client.request
        .mockRejectedValueOnce(Object.assign(new Error('not a supported version'), { status: 400 }))
        .mockRejectedValueOnce(Object.assign(new Error('still bad'), { status: 400 }));

      await expect(configureApiVersion(client, 'https://ghes.example.com/api/v3')).rejects.toThrow('still bad');
      expect(client.hook.before).not.toHaveBeenCalled();
    });

    test('should probe when API URL cannot be parsed', async () => {
      const client = createClient();

      await configureApiVersion(client, 'not a url');

      expect(client.request).toHaveBeenCalledTimes(1);
    });
  });

  describe('syncDependabotYml', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
      mockOctokit.rest.pulls.update.mockClear();
    });

    test('should create dependabot.yml when it does not exist', async () => {
      const testDependabotContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "weekly"';

      setMockFileContent(testDependabotContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File does not exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 }) // Branch check
        .mockResolvedValueOnce({
          // Default branch ref
          data: { object: { sha: 'abc123' } }
        });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 42,
          html_url: 'https://github.com/owner/repo/pull/42'
        }
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: add dependabot.yml',
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('created');
      expect(result.prNumber).toBe(42);
      expect(mockOctokit.rest.git.createRef).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo',
          path: '.github/dependabot.yml',
          branch: 'dependabot-yml-sync'
        })
      );
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalled();
    });

    test('should update dependabot.yml when content differs', async () => {
      const newContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "daily"';
      const oldContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "weekly"';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with different content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-456',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef.mockRejectedValueOnce({ status: 404 }).mockResolvedValueOnce({
        data: { object: { sha: 'abc123' } }
      });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 43,
          html_url: 'https://github.com/owner/repo/pull/43'
        }
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('updated');
      expect(result.prNumber).toBe(43);
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          sha: 'file-sha-456'
        })
      );
    });

    test('should not create PR when content is unchanged', async () => {
      const content =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "weekly"';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with same content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-789',
          content: Buffer.from(content).toString('base64')
        }
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('unchanged');
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
    });

    test('should update existing branch when branch already exists', async () => {
      const newContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "daily"';
      const oldContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "weekly"';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with different content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-777',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch already exists
      mockOctokit.rest.git.getRef
        .mockResolvedValueOnce({
          // Branch exists
          data: { object: { sha: 'branch-sha-123' } }
        })
        .mockResolvedValueOnce({
          // Default branch ref
          data: { object: { sha: 'main-sha-456' } }
        });

      mockOctokit.rest.git.updateRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 44,
          html_url: 'https://github.com/owner/repo/pull/44'
        }
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('updated');
      expect(result.prNumber).toBe(44);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.updateRef).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ref: 'heads/dependabot-yml-sync',
        sha: 'main-sha-456',
        force: true
      });
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalled();
    });

    test('should update existing PR when content differs', async () => {
      const newContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "daily"';
      const oldContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "weekly"';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // First call: check default branch (for initial comparison)
      // Second call: check PR branch (for PR update comparison)
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(oldContent).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
        data: { commit: { sha: 'new-commit-sha' } }
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('pr-updated');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(result.message).toContain('Updated');
      expect(result.message).toContain('PR #50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          branch: 'dependabot-yml-sync',
          sha: 'file-sha-pr-branch'
        })
      );
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should report pr-up-to-date when PR exists with same content', async () => {
      const newContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "daily"';
      const oldContent =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "weekly"';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // Default branch has old content, but PR branch already has the new content
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(newContent).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('pr-up-to-date');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(result.message).toContain('already has the latest');
      expect(result.message).toContain('PR #50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should create file in PR branch when file does not exist in PR branch', async () => {
      const newContent = 'version: 2\nupdates:\n  - package-ecosystem: "npm"';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // First call: file doesn't exist in default branch
      // Second call: file doesn't exist in PR branch either
      mockOctokit.rest.repos.getContent.mockRejectedValueOnce({ status: 404 }).mockRejectedValueOnce({ status: 404 });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
        data: { commit: { sha: 'new-commit-sha' } }
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: add dependabot.yml',
        false
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('pr-updated-created');
      expect(result.prNumber).toBe(50);
      expect(result.message).toContain('Created');
      expect(result.message).toContain('PR #50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          branch: 'dependabot-yml-sync',
          sha: undefined
        })
      );
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode with existing PR needing update', async () => {
      const newContent = 'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    schedule:\n      interval: "daily"';
      const oldContent = 'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    schedule:\n      interval: "weekly"';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(oldContent).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('would-update-pr');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(result.dryRun).toBe(true);
      expect(result.message).toContain('Would update');
      expect(result.message).toContain('PR #50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode', async () => {
      const newContent = 'version: 2\nupdates:\n  - package-ecosystem: "npm"';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      // No existing PR
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: add dependabot.yml',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('would-create');
      expect(result.dryRun).toBe(true);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle invalid repository format', async () => {
      const result = await syncDependabotYml(
        mockOctokit,
        'invalid-repo-format',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle missing dependabot.yml file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './nonexistent.yml',
        'chore: update dependabot.yml',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read file at');
    });

    test('should handle API errors', async () => {
      setMockFileContent('version: 2');

      mockOctokit.rest.repos.get.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync dependabot.yml');
    });
  });

  describe('syncRepositoryRuleset', () => {
    test('should create ruleset when it does not exist', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        conditions: { ref_name: { include: ['~ALL'] } },
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([]);
      mockOctokit.rest.repos.createRepoRuleset.mockResolvedValue({
        data: { id: 123, name: 'ci' }
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('created');
      expect(result.rulesetId).toBe(123);
      expect(mockOctokit.paginate).toHaveBeenCalledWith(mockOctokit.rest.repos.getRepoRulesets, {
        owner: 'owner',
        repo: 'repo',
        per_page: 100,
        includes_parents: false
      });
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ...rulesetConfig
      });
    });

    test('should update existing ruleset when content differs', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRuleset = {
        id: 456,
        name: 'ci',
        target: 'branch',
        enforcement: 'disabled', // Different from config
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([{ id: 456, name: 'ci', enforcement: 'disabled' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: existingRuleset
      });
      mockOctokit.rest.repos.updateRepoRuleset.mockResolvedValue({
        data: { id: 456, name: 'ci' }
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('updated');
      expect(result.rulesetId).toBe(456);
      expect(mockOctokit.rest.repos.getRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ruleset_id: 456
      });
      expect(mockOctokit.rest.repos.updateRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ruleset_id: 456,
        ...rulesetConfig
      });
    });

    test('should not update ruleset when content is unchanged', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        conditions: { ref_name: { include: ['~ALL'] } },
        rules: [{ type: 'deletion' }]
      };

      const existingRuleset = {
        id: 789,
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        conditions: { ref_name: { include: ['~ALL'], exclude: [] } },
        rules: [{ type: 'deletion' }],
        // GitHub materializes this optional field even when it is omitted from the source config.
        bypass_actors: [],
        // These fields are returned by API but should be ignored in comparison
        source_type: 'Repository',
        source: 'owner/repo',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([{ id: 789, name: 'ci' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: existingRuleset
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('unchanged');
      expect(result.rulesetId).toBe(789);
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.repos.getRepoRuleset).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.updateRepoRuleset).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createRepoRuleset).not.toHaveBeenCalled();
    });

    test('should update ruleset when GitHub retains an omitted non-empty field', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };
      const existingRuleset = { id: 789, ...rulesetConfig, some_future_field: 'old-value' };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([{ id: 789, name: 'ci' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({ data: existingRuleset });
      mockOctokit.rest.repos.updateRepoRuleset.mockResolvedValue({});

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.ruleset).toBe('updated');
      expect(mockOctokit.rest.repos.updateRepoRuleset).toHaveBeenCalledTimes(1);
    });

    test('should update ruleset when an explicitly configured array has extra entries', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }],
        bypass_actors: [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }]
      };
      const existingRuleset = {
        id: 789,
        ...rulesetConfig,
        bypass_actors: [
          ...rulesetConfig.bypass_actors,
          { actor_id: 6, actor_type: 'RepositoryRole', bypass_mode: 'always' }
        ]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([{ id: 789, name: 'ci' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({ data: existingRuleset });
      mockOctokit.rest.repos.updateRepoRuleset.mockResolvedValue({});

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.ruleset).toBe('updated');
      expect(mockOctokit.rest.repos.updateRepoRuleset).toHaveBeenCalledTimes(1);
    });

    test('should not update ruleset when source config contains API-only fields', async () => {
      // Source config that looks like a raw API response export (has API-only fields)
      const rulesetConfig = {
        id: 9620349,
        name: 'ci',
        target: 'branch',
        source_type: 'Repository',
        source: 'some-owner/some-repo',
        enforcement: 'active',
        conditions: {
          ref_name: {
            exclude: [],
            include: ['~DEFAULT_BRANCH']
          }
        },
        rules: [{ type: 'deletion' }, { type: 'non_fast_forward' }],
        node_id: 'RRS_lACqUmVwb3NpdG9yec4uPAeNzgCTID8',
        created_at: '2025-11-08T08:49:56.048-06:00',
        updated_at: '2025-11-08T08:49:56.128-06:00',
        bypass_actors: [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }],
        current_user_can_bypass: 'always',
        _links: {
          self: { href: 'https://api.github.com/repos/some-owner/some-repo/rulesets/9620349' },
          html: { href: 'https://github.com/some-owner/some-repo/rules/9620349' }
        }
      };

      // Existing ruleset from API (matches the relevant fields)
      const existingRuleset = {
        id: 456,
        name: 'ci',
        target: 'branch',
        source_type: 'Repository',
        source: 'owner/repo',
        enforcement: 'active',
        conditions: {
          ref_name: {
            exclude: [],
            include: ['~DEFAULT_BRANCH']
          }
        },
        rules: [{ type: 'deletion' }, { type: 'non_fast_forward' }],
        bypass_actors: [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }],
        current_user_can_bypass: 'always'
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([{ id: 456, name: 'ci' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: existingRuleset
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('unchanged');
      expect(result.rulesetId).toBe(456);
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.repos.getRepoRuleset).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.updateRepoRuleset).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createRepoRuleset).not.toHaveBeenCalled();
    });

    test('should detect changes in non-blocklisted fields during comparison', async () => {
      // Source config has an unknown writable field that differs from API
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }],
        some_future_field: 'new-value'
      };

      const existingRuleset = {
        id: 789,
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }],
        source_type: 'Repository',
        source: 'owner/repo',
        some_future_field: 'old-value'
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([{ id: 789, name: 'ci' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: existingRuleset
      });
      mockOctokit.rest.repos.updateRepoRuleset.mockResolvedValue({});

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('updated');
      expect(mockOctokit.rest.repos.updateRepoRuleset).toHaveBeenCalledTimes(1);
    });

    test('should handle dry-run mode for creation', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([]);

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, true);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('would-create');
      expect(result.dryRun).toBe(true);
      expect(mockOctokit.rest.repos.createRepoRuleset).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode for update', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRuleset = {
        id: 456,
        name: 'ci',
        target: 'branch',
        enforcement: 'disabled', // Different from config
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([{ id: 456, name: 'ci', enforcement: 'disabled' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: existingRuleset
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, true);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('would-update');
      expect(result.dryRun).toBe(true);
      expect(mockOctokit.rest.repos.getRepoRuleset).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.updateRepoRuleset).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createRepoRuleset).not.toHaveBeenCalled();
    });

    test('should handle invalid repository format', async () => {
      const result = await syncRepositoryRuleset(mockOctokit, 'invalid-repo-format', './ruleset.json', false, false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle missing ruleset file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './nonexistent.json', false, false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read or parse ruleset file');
    });

    test('should handle invalid JSON in ruleset file', async () => {
      setMockFileContent('{ invalid json }');

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './invalid.json', false, false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read or parse ruleset file');
    });

    test('should handle ruleset without name', async () => {
      const rulesetConfig = {
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('must include a "name" field');
    });

    test('should handle API errors', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync ruleset');
    });

    test('should handle 404 errors when rulesets are not enabled', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      const error404 = new Error('Not Found');
      error404.status = 404;
      mockOctokit.paginate.mockRejectedValue(error404);
      mockOctokit.rest.repos.createRepoRuleset.mockResolvedValue({
        data: { id: 123, name: 'ci' }
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('created');
    });

    test('should paginate when fetching existing rulesets', async () => {
      const rulesetConfig = {
        name: 'new-ruleset',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      // Simulate paginated response with many rulesets
      const existingRulesets = Array.from({ length: 150 }, (_, i) => ({
        id: i + 1,
        name: `ruleset-${i + 1}`
      }));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);
      mockOctokit.rest.repos.createRepoRuleset.mockResolvedValue({
        data: { id: 999, name: 'new-ruleset' }
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('created');
      expect(mockOctokit.paginate).toHaveBeenCalledWith(mockOctokit.rest.repos.getRepoRulesets, {
        owner: 'owner',
        repo: 'repo',
        per_page: 100,
        includes_parents: false
      });
    });

    test('should exclude organization rulesets from delete-unmanaged', async () => {
      const rulesetConfig = {
        name: 'repo-ruleset',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      // includes_parents=false means org rulesets won't appear here,
      // so only repo-level rulesets are returned
      mockOctokit.paginate.mockResolvedValue([
        { id: 1, name: 'repo-ruleset' },
        { id: 2, name: 'unmanaged-repo-ruleset' }
      ]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: rulesetConfig
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', true, false);

      expect(result.success).toBe(true);
      // Should only delete the unmanaged repo ruleset, not any org rulesets
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledTimes(1);
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ruleset_id: 2
      });
      // Verify includes_parents=false was passed
      expect(mockOctokit.paginate).toHaveBeenCalledWith(
        mockOctokit.rest.repos.getRepoRulesets,
        expect.objectContaining({ includes_parents: false })
      );
    });

    test('should delete unmanaged rulesets when updating a ruleset', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }, { type: 'pull_request' }] // Different from existing
      };

      const existingRulesets = [
        { id: 123, name: 'ci' },
        { id: 456, name: 'old-ruleset' }
      ];

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: {
          id: 123,
          name: 'ci',
          target: 'branch',
          enforcement: 'active',
          rules: [{ type: 'deletion' }] // Different - triggers update
        }
      });
      mockOctokit.rest.repos.updateRepoRuleset.mockResolvedValue({});
      mockOctokit.rest.repos.deleteRepoRuleset.mockResolvedValue({});

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', true, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('updated');
      expect(result.deletedRulesets).toHaveLength(1);
      expect(result.deletedRulesets[0].name).toBe('old-ruleset');
      expect(result.deletedRulesets[0].deleted).toBe(true);
      expect(mockOctokit.rest.repos.updateRepoRuleset).toHaveBeenCalledTimes(1);
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ruleset_id: 456
      });
    });

    test('should delete unmanaged rulesets when creating a new ruleset', async () => {
      const rulesetConfig = {
        name: 'new-ruleset',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRulesets = [
        { id: 456, name: 'old-ruleset' },
        { id: 789, name: 'another-old-ruleset' }
      ];

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);
      mockOctokit.rest.repos.createRepoRuleset.mockResolvedValue({
        data: { id: 999, name: 'new-ruleset' }
      });
      mockOctokit.rest.repos.deleteRepoRuleset.mockResolvedValue({});

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', true, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('created');
      expect(result.rulesetId).toBe(999);
      expect(result.deletedRulesets).toHaveLength(2);
      expect(result.deletedRulesets[0].name).toBe('old-ruleset');
      expect(result.deletedRulesets[0].deleted).toBe(true);
      expect(result.deletedRulesets[1].name).toBe('another-old-ruleset');
      expect(result.deletedRulesets[1].deleted).toBe(true);
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenCalledTimes(1);
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledTimes(2);
    });

    test('should delete unmanaged rulesets when delete-unmanaged-rulesets is enabled', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRulesets = [
        { id: 123, name: 'ci' },
        { id: 456, name: 'ci2' },
        { id: 789, name: 'old-ruleset' }
      ];

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: {
          id: 123,
          name: 'ci',
          target: 'branch',
          enforcement: 'active',
          rules: [{ type: 'deletion' }]
        }
      });
      mockOctokit.rest.repos.deleteRepoRuleset.mockResolvedValue({});

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', true, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('unchanged');
      expect(result.deletedRulesets).toHaveLength(2);
      expect(result.deletedRulesets[0].name).toBe('ci2');
      expect(result.deletedRulesets[0].deleted).toBe(true);
      expect(result.deletedRulesets[1].name).toBe('old-ruleset');
      expect(result.deletedRulesets[1].deleted).toBe(true);
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledTimes(2);
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ruleset_id: 456
      });
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ruleset_id: 789
      });
    });

    test('should handle delete-unmanaged-rulesets in dry-run mode', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRulesets = [
        { id: 123, name: 'ci' },
        { id: 456, name: 'ci2' }
      ];

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: {
          id: 123,
          name: 'ci',
          target: 'branch',
          enforcement: 'active',
          rules: [{ type: 'deletion' }]
        }
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', true, true);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('unchanged');
      expect(result.deletedRulesets).toHaveLength(1);
      expect(result.deletedRulesets[0].name).toBe('ci2');
      expect(result.deletedRulesets[0].wouldDelete).toBe(true);
      expect(result.deletedRulesets[0].deleted).toBe(false);
      expect(mockOctokit.rest.repos.deleteRepoRuleset).not.toHaveBeenCalled();
    });

    test('should handle delete-unmanaged-rulesets in dry-run mode when updating', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRulesets = [
        { id: 123, name: 'ci' },
        { id: 456, name: 'unmanaged-ruleset' }
      ];

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: {
          id: 123,
          name: 'ci',
          target: 'branch',
          enforcement: 'disabled', // Different from config, triggers update
          rules: [{ type: 'deletion' }]
        }
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', true, true);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('would-update');
      expect(result.deletedRulesets).toHaveLength(1);
      expect(result.deletedRulesets[0].name).toBe('unmanaged-ruleset');
      expect(result.deletedRulesets[0].wouldDelete).toBe(true);
      expect(result.deletedRulesets[0].deleted).toBe(false);
      expect(mockOctokit.rest.repos.updateRepoRuleset).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.deleteRepoRuleset).not.toHaveBeenCalled();
    });

    test('should handle delete-unmanaged-rulesets in dry-run mode when creating', async () => {
      const rulesetConfig = {
        name: 'new-ruleset',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRulesets = [{ id: 456, name: 'unmanaged-ruleset' }];

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', true, true);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('would-create');
      expect(result.deletedRulesets).toHaveLength(1);
      expect(result.deletedRulesets[0].name).toBe('unmanaged-ruleset');
      expect(result.deletedRulesets[0].wouldDelete).toBe(true);
      expect(result.deletedRulesets[0].deleted).toBe(false);
      expect(mockOctokit.rest.repos.createRepoRuleset).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.deleteRepoRuleset).not.toHaveBeenCalled();
    });

    test('should not delete rulesets when delete-unmanaged-rulesets is disabled', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRulesets = [
        { id: 123, name: 'ci' },
        { id: 456, name: 'ci2' }
      ];

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: {
          id: 123,
          name: 'ci',
          target: 'branch',
          enforcement: 'active',
          rules: [{ type: 'deletion' }]
        }
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('unchanged');
      expect(result.deletedRulesets).toBeUndefined();
      expect(mockOctokit.rest.repos.deleteRepoRuleset).not.toHaveBeenCalled();
    });

    test('should handle deletion errors gracefully when deleting unmanaged rulesets', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const existingRulesets = [
        { id: 123, name: 'ci' },
        { id: 456, name: 'ci2' }
      ];

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue(existingRulesets);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: {
          id: 123,
          name: 'ci',
          target: 'branch',
          enforcement: 'active',
          rules: [{ type: 'deletion' }]
        }
      });
      mockOctokit.rest.repos.deleteRepoRuleset.mockRejectedValue(new Error('Permission denied'));

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', true, false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('unchanged');
      expect(result.deletedRulesets).toHaveLength(1);
      expect(result.deletedRulesets[0].name).toBe('ci2');
      expect(result.deletedRulesets[0].deleted).toBe(false);
      expect(result.deletedRulesets[0].error).toContain('Permission denied');
    });
  });

  // ─── parseRulesetsFileValue ──────────────────────────────────────────

  describe('parseRulesetsFileValue', () => {
    test('should parse a single file path string', () => {
      const result = parseRulesetsFileValue('./rulesets/branch.json');
      expect(result).toEqual(['./rulesets/branch.json']);
    });

    test('should parse comma-separated file paths', () => {
      const result = parseRulesetsFileValue('./rulesets/branch.json, ./rulesets/tag.json');
      expect(result).toEqual(['./rulesets/branch.json', './rulesets/tag.json']);
    });

    test('should parse newline-separated file paths', () => {
      const result = parseRulesetsFileValue('./rulesets/branch.json\n./rulesets/tag.json\n');
      expect(result).toEqual(['./rulesets/branch.json', './rulesets/tag.json']);
    });

    test('should parse mixed comma- and newline-separated file paths', () => {
      const result = parseRulesetsFileValue('./rulesets/branch.json,\r\n./rulesets/tag.json\n./rulesets/release.json');
      expect(result).toEqual(['./rulesets/branch.json', './rulesets/tag.json', './rulesets/release.json']);
    });

    test('should parse a YAML array of file paths', () => {
      const result = parseRulesetsFileValue(['./rulesets/branch.json', './rulesets/tag.json']);
      expect(result).toEqual(['./rulesets/branch.json', './rulesets/tag.json']);
    });

    test('should trim whitespace from paths', () => {
      const result = parseRulesetsFileValue('  ./rulesets/branch.json  ,  ./rulesets/tag.json  ');
      expect(result).toEqual(['./rulesets/branch.json', './rulesets/tag.json']);
    });

    test('should return empty array for empty string', () => {
      const result = parseRulesetsFileValue('');
      expect(result).toEqual([]);
    });

    test('should return empty array for null/undefined', () => {
      expect(parseRulesetsFileValue(null)).toEqual([]);
      expect(parseRulesetsFileValue(undefined)).toEqual([]);
    });

    test('should throw for invalid type', () => {
      expect(() => parseRulesetsFileValue(123)).toThrow(
        'expected a string, comma- or newline-separated string, or array of strings'
      );
    });

    test('should throw for empty array entries', () => {
      expect(() => parseRulesetsFileValue(['./rulesets/branch.json', ''])).toThrow('expected non-empty strings');
    });

    test('should include context in error messages', () => {
      expect(() => parseRulesetsFileValue(123, 'owner/repo')).toThrow('for repo "owner/repo"');
    });
  });

  describe('parseMultiValueInput', () => {
    test('should parse comma-, newline-, and CRLF-separated values', () => {
      expect(parseMultiValueInput('one, two\nthree\r\nfour')).toEqual(['one', 'two', 'three', 'four']);
    });

    test('should trim values and remove empty entries', () => {
      expect(parseMultiValueInput(' one ,, \n two \r\n')).toEqual(['one', 'two']);
    });

    test('should return an empty array for empty or non-string values', () => {
      expect(parseMultiValueInput('')).toEqual([]);
      expect(parseMultiValueInput(null)).toEqual([]);
    });
  });

  describe('stripRulesetReadonlyFields', () => {
    test('should strip all known read-only fields', () => {
      const input = {
        id: 123,
        node_id: 'RRS_abc',
        source: 'owner/repo',
        source_type: 'Repository',
        created_at: '2025-01-01T00:00:00Z',
        updated_at: '2025-01-01T00:00:00Z',
        _links: { self: { href: 'https://example.com' } },
        current_user_can_bypass: 'always',
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      const result = stripRulesetReadonlyFields(input);

      expect(result).toEqual({
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      });
    });

    test('should pass through unknown fields', () => {
      const input = {
        name: 'ci',
        enforcement: 'active',
        some_new_field: 'value'
      };

      const result = stripRulesetReadonlyFields(input);

      expect(result).toEqual(input);
    });

    test('should return empty object for config with only read-only fields', () => {
      const input = { id: 1, node_id: 'abc' };
      const result = stripRulesetReadonlyFields(input);
      expect(result).toEqual({});
    });
  });

  // ─── syncRepositoryRulesets (multi-file) ──────────────────────────────

  describe('syncRepositoryRulesets', () => {
    test('should create multiple rulesets when none exist', async () => {
      const branchRuleset = {
        name: 'branch-protection',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };
      const tagRuleset = {
        name: 'tag-protection',
        target: 'tag',
        enforcement: 'active',
        rules: [{ type: 'non_fast_forward' }]
      };

      mockFs.readFileSync.mockImplementation(filePath => {
        if (filePath === './rulesets/branch.json') return JSON.stringify(branchRuleset);
        if (filePath === './rulesets/tag.json') return JSON.stringify(tagRuleset);
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) return mockActionYmlContent;
        return '';
      });

      mockOctokit.paginate.mockResolvedValue([]);
      mockOctokit.rest.repos.createRepoRuleset
        .mockResolvedValueOnce({ data: { id: 100, name: 'branch-protection' } })
        .mockResolvedValueOnce({ data: { id: 200, name: 'tag-protection' } });

      const result = await syncRepositoryRulesets(
        mockOctokit,
        'owner/repo',
        ['./rulesets/branch.json', './rulesets/tag.json'],
        false,
        false
      );

      expect(result.success).toBe(true);
      expect(result.subResults).toHaveLength(2);
      expect(result.subResults[0].kind).toBe('ruleset-create');
      expect(result.subResults[0].message).toContain('branch-protection');
      expect(result.subResults[0].rulesetName).toBe('branch-protection');
      expect(result.subResults[1].kind).toBe('ruleset-create');
      expect(result.subResults[1].message).toContain('tag-protection');
      expect(result.subResults[1].rulesetName).toBe('tag-protection');
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenCalledTimes(2);
    });

    test('should preserve all managed rulesets when deleting unmanaged', async () => {
      const branchRuleset = {
        name: 'branch-protection',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };
      const tagRuleset = {
        name: 'tag-protection',
        target: 'tag',
        enforcement: 'active',
        rules: [{ type: 'non_fast_forward' }]
      };

      mockFs.readFileSync.mockImplementation(filePath => {
        if (filePath === './rulesets/branch.json') return JSON.stringify(branchRuleset);
        if (filePath === './rulesets/tag.json') return JSON.stringify(tagRuleset);
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) return mockActionYmlContent;
        return '';
      });

      mockOctokit.paginate.mockResolvedValue([
        { id: 100, name: 'branch-protection' },
        { id: 200, name: 'tag-protection' },
        { id: 300, name: 'old-unmanaged-ruleset' }
      ]);
      mockOctokit.rest.repos.getRepoRuleset
        .mockResolvedValueOnce({ data: { id: 100, ...branchRuleset } })
        .mockResolvedValueOnce({ data: { id: 200, ...tagRuleset } });
      mockOctokit.rest.repos.deleteRepoRuleset.mockResolvedValue({});

      const result = await syncRepositoryRulesets(
        mockOctokit,
        'owner/repo',
        ['./rulesets/branch.json', './rulesets/tag.json'],
        true,
        false
      );

      expect(result.success).toBe(true);
      // Both managed rulesets are unchanged, so no create/update subResults
      const deleteResults = result.subResults.filter(s => s.kind === 'ruleset-delete');
      expect(deleteResults).toHaveLength(1);
      expect(deleteResults[0].message).toContain('old-unmanaged-ruleset');
      // Backward-compat
      expect(result.deletedRulesets).toHaveLength(1);
      expect(result.deletedRulesets[0].name).toBe('old-unmanaged-ruleset');
      expect(result.deletedRulesets[0].deleted).toBe(true);
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledTimes(1);
      expect(mockOctokit.rest.repos.deleteRepoRuleset).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ruleset_id: 300
      });
    });

    test('should handle mixed create and update across multiple rulesets', async () => {
      const branchRuleset = {
        name: 'branch-protection',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };
      const tagRuleset = {
        name: 'tag-protection',
        target: 'tag',
        enforcement: 'active',
        rules: [{ type: 'non_fast_forward' }]
      };

      mockFs.readFileSync.mockImplementation(filePath => {
        if (filePath === './rulesets/branch.json') return JSON.stringify(branchRuleset);
        if (filePath === './rulesets/tag.json') return JSON.stringify(tagRuleset);
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) return mockActionYmlContent;
        return '';
      });

      // Only branch-protection exists, tag-protection is new
      mockOctokit.paginate.mockResolvedValue([{ id: 100, name: 'branch-protection' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValueOnce({
        data: {
          id: 100,
          name: 'branch-protection',
          target: 'branch',
          enforcement: 'disabled',
          rules: [{ type: 'deletion' }]
        }
      });
      mockOctokit.rest.repos.updateRepoRuleset.mockResolvedValue({});
      mockOctokit.rest.repos.createRepoRuleset.mockResolvedValue({
        data: { id: 200, name: 'tag-protection' }
      });

      const result = await syncRepositoryRulesets(
        mockOctokit,
        'owner/repo',
        ['./rulesets/branch.json', './rulesets/tag.json'],
        false,
        false
      );

      expect(result.success).toBe(true);
      expect(result.subResults).toHaveLength(2);
      expect(result.subResults[0].kind).toBe('ruleset-update');
      expect(result.subResults[0].rulesetName).toBe('branch-protection');
      expect(result.subResults[1].kind).toBe('ruleset-create');
      expect(result.subResults[1].rulesetName).toBe('tag-protection');
      expect(mockOctokit.rest.repos.updateRepoRuleset).toHaveBeenCalledTimes(1);
      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenCalledTimes(1);
    });

    test('backward-compatible single-file call via syncRepositoryRuleset still works', async () => {
      const rulesetConfig = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([]);
      mockOctokit.rest.repos.createRepoRuleset.mockResolvedValue({
        data: { id: 123, name: 'ci' }
      });

      const result = await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false);

      expect(result.success).toBe(true);
      expect(result.ruleset).toBe('created');
      expect(result.rulesetId).toBe(123);
      expect(result.subResults).toHaveLength(1);
    });

    test('should fail fast when duplicate ruleset names are found across files', async () => {
      const rulesetA = {
        name: 'ci',
        target: 'branch',
        enforcement: 'active',
        rules: [{ type: 'deletion' }]
      };
      const rulesetB = {
        name: 'ci',
        target: 'branch',
        enforcement: 'disabled',
        rules: [{ type: 'non_fast_forward' }]
      };

      mockFs.readFileSync.mockImplementation(filePath => {
        if (filePath === './rulesets/a.json') return JSON.stringify(rulesetA);
        if (filePath === './rulesets/b.json') return JSON.stringify(rulesetB);
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) return mockActionYmlContent;
        return '';
      });

      const result = await syncRepositoryRulesets(
        mockOctokit,
        'owner/repo',
        ['./rulesets/a.json', './rulesets/b.json'],
        false,
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Duplicate ruleset name');
      expect(result.error).toContain('ci');
      // Should not have tried to fetch or create anything
      expect(mockOctokit.paginate).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createRepoRuleset).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.updateRepoRuleset).not.toHaveBeenCalled();
    });

    test('should strip read-only fields when creating a ruleset', async () => {
      const rulesetConfig = {
        id: 9999,
        node_id: 'RRS_abc123',
        name: 'ci',
        target: 'branch',
        source_type: 'Repository',
        source: 'some-owner/some-repo',
        enforcement: 'active',
        rules: [{ type: 'deletion' }],
        created_at: '2025-01-01T00:00:00Z',
        updated_at: '2025-01-01T00:00:00Z',
        current_user_can_bypass: 'always',
        _links: { self: { href: 'https://api.github.com/repos/some-owner/some-repo/rulesets/9999' } }
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([]);
      mockOctokit.rest.repos.createRepoRuleset.mockResolvedValue({
        data: { id: 100, name: 'ci' }
      });

      await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(mockOctokit.rest.repos.createRepoRuleset).toHaveBeenCalledTimes(1);
      const callArgs = mockOctokit.rest.repos.createRepoRuleset.mock.calls[0][0];
      // Read-only fields must not be present
      expect(callArgs).not.toHaveProperty('id');
      expect(callArgs).not.toHaveProperty('node_id');
      expect(callArgs).not.toHaveProperty('source');
      expect(callArgs).not.toHaveProperty('source_type');
      expect(callArgs).not.toHaveProperty('created_at');
      expect(callArgs).not.toHaveProperty('updated_at');
      expect(callArgs).not.toHaveProperty('current_user_can_bypass');
      expect(callArgs).not.toHaveProperty('_links');
      // Writable fields must still be present
      expect(callArgs).toHaveProperty('name', 'ci');
      expect(callArgs).toHaveProperty('target', 'branch');
      expect(callArgs).toHaveProperty('enforcement', 'active');
      expect(callArgs).toHaveProperty('rules');
    });

    test('should strip read-only fields when updating a ruleset', async () => {
      const rulesetConfig = {
        id: 9999,
        node_id: 'RRS_abc123',
        name: 'ci',
        target: 'branch',
        source_type: 'Repository',
        source: 'some-owner/some-repo',
        enforcement: 'active',
        rules: [{ type: 'deletion' }, { type: 'non_fast_forward' }],
        created_at: '2025-01-01T00:00:00Z',
        updated_at: '2025-01-01T00:00:00Z',
        current_user_can_bypass: 'always',
        _links: { self: { href: 'https://api.github.com/repos/some-owner/some-repo/rulesets/9999' } }
      };

      setMockFileContent(JSON.stringify(rulesetConfig));
      mockOctokit.paginate.mockResolvedValue([{ id: 456, name: 'ci' }]);
      mockOctokit.rest.repos.getRepoRuleset.mockResolvedValue({
        data: {
          id: 456,
          name: 'ci',
          target: 'branch',
          enforcement: 'disabled',
          rules: [{ type: 'deletion' }]
        }
      });
      mockOctokit.rest.repos.updateRepoRuleset.mockResolvedValue({});

      await syncRepositoryRuleset(mockOctokit, 'owner/repo', './ruleset.json', false, false);

      expect(mockOctokit.rest.repos.updateRepoRuleset).toHaveBeenCalledTimes(1);
      const callArgs = mockOctokit.rest.repos.updateRepoRuleset.mock.calls[0][0];
      // Read-only fields must not be present
      expect(callArgs).not.toHaveProperty('id');
      expect(callArgs).not.toHaveProperty('node_id');
      expect(callArgs).not.toHaveProperty('source');
      expect(callArgs).not.toHaveProperty('source_type');
      expect(callArgs).not.toHaveProperty('created_at');
      expect(callArgs).not.toHaveProperty('updated_at');
      expect(callArgs).not.toHaveProperty('current_user_can_bypass');
      expect(callArgs).not.toHaveProperty('_links');
      // Writable fields must still be present
      expect(callArgs).toHaveProperty('name', 'ci');
      expect(callArgs).toHaveProperty('target', 'branch');
      expect(callArgs).toHaveProperty('enforcement', 'active');
      expect(callArgs).toHaveProperty('rules');
      // Must include the ruleset_id for the update
      expect(callArgs).toHaveProperty('ruleset_id', 456);
    });
  });

  describe('syncPullRequestTemplate', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
      mockOctokit.rest.pulls.update.mockClear();
    });

    test('should create pull request template when it does not exist', async () => {
      const testTemplateContent = '## Description\n\nDescribe your changes here\n\n## Checklist\n\n- [ ] Tests added';

      setMockFileContent(testTemplateContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File does not exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 }) // Branch check
        .mockResolvedValueOnce({
          // Default branch ref
          data: { object: { sha: 'abc123' } }
        });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 42,
          html_url: 'https://github.com/owner/repo/pull/42'
        }
      });

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './pull_request_template.md',
        'chore: add pull request template',
        false
      );

      expect(result.success).toBe(true);
      expect(result.pullRequestTemplate).toBe('created');
      expect(result.prNumber).toBe(42);
      expect(mockOctokit.rest.git.createRef).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo',
          path: '.github/pull_request_template.md',
          branch: 'pull-request-template-sync'
        })
      );
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalled();
    });

    test('should update pull request template when content differs', async () => {
      const newContent =
        '## Description\n\nDescribe your changes here\n\n## Checklist\n\n- [ ] Tests added\n- [ ] Docs updated';
      const oldContent = '## Description\n\nDescribe your changes here';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with different content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-456',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef.mockRejectedValueOnce({ status: 404 }).mockResolvedValueOnce({
        data: { object: { sha: 'abc123' } }
      });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 43,
          html_url: 'https://github.com/owner/repo/pull/43'
        }
      });

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './pull_request_template.md',
        'chore: update pull request template',
        false
      );

      expect(result.success).toBe(true);
      expect(result.pullRequestTemplate).toBe('updated');
      expect(result.prNumber).toBe(43);
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          sha: 'file-sha-456'
        })
      );
    });

    test('should not create PR when content is unchanged', async () => {
      const content = '## Description\n\nDescribe your changes here';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with same content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-789',
          content: Buffer.from(content).toString('base64')
        }
      });

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './pull_request_template.md',
        'chore: update pull request template',
        false
      );

      expect(result.success).toBe(true);
      expect(result.pullRequestTemplate).toBe('unchanged');
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
    });

    test('should update existing branch when branch already exists', async () => {
      const newContent = '## Description\n\nNew content';
      const oldContent = '## Description\n\nOld content';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with different content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-777',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch already exists
      mockOctokit.rest.git.getRef
        .mockResolvedValueOnce({
          // Branch exists
          data: { object: { sha: 'branch-sha-123' } }
        })
        .mockResolvedValueOnce({
          // Default branch ref
          data: { object: { sha: 'main-sha-456' } }
        });

      mockOctokit.rest.git.updateRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 44,
          html_url: 'https://github.com/owner/repo/pull/44'
        }
      });

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './pull_request_template.md',
        'chore: update pull request template',
        false
      );

      expect(result.success).toBe(true);
      expect(result.pullRequestTemplate).toBe('updated');
      expect(result.prNumber).toBe(44);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.updateRef).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ref: 'heads/pull-request-template-sync',
        sha: 'main-sha-456',
        force: true
      });
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalled();
    });

    test('should update existing PR when content differs', async () => {
      const newContent = '## Description\n\nNew content';
      const oldContent = '## Description\n\nOld content';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // First call: check default branch, second call: check PR branch
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(oldContent).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
        data: { commit: { sha: 'new-commit-sha' } }
      });

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './pull_request_template.md',
        'chore: update pull request template',
        false
      );

      expect(result.success).toBe(true);
      expect(result.pullRequestTemplate).toBe('pr-updated');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          branch: 'pull-request-template-sync',
          sha: 'file-sha-pr-branch'
        })
      );
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should report pr-up-to-date when PR exists with same content', async () => {
      const content = '## Description\n\nSame content';
      const oldContent = '## Description\n\nOld content';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // Default branch has old content, but PR branch already has the new content
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(content).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './pull_request_template.md',
        'chore: update pull request template',
        false
      );

      expect(result.success).toBe(true);
      expect(result.pullRequestTemplate).toBe('pr-up-to-date');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(result.message).toContain('already has the latest');
      expect(result.message).toContain('PR #50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode', async () => {
      const newContent = '## Description\n\nNew template';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      // No existing PR
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './pull_request_template.md',
        'chore: add pull request template',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.pullRequestTemplate).toBe('would-create');
      expect(result.dryRun).toBe(true);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle invalid repository format', async () => {
      const result = await syncPullRequestTemplate(
        mockOctokit,
        'invalid-repo-format',
        './pull_request_template.md',
        'chore: update pull request template',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle missing template file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './nonexistent.md',
        'chore: update pull request template',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read file at');
    });

    test('should handle API errors', async () => {
      setMockFileContent('## Description');

      mockOctokit.rest.repos.get.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncPullRequestTemplate(
        mockOctokit,
        'owner/repo',
        './pull_request_template.md',
        'chore: update pull request template',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync pull request template');
    });
  });

  describe('syncWorkflowFiles', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
      mockOctokit.rest.pulls.update.mockClear();
    });

    test('should create workflow files when they do not exist', async () => {
      const testWorkflowContent = 'name: CI\non: [push]\njobs:\n  build:\n    runs-on: ubuntu-latest';

      setMockFileContent(testWorkflowContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // Files do not exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 }) // Branch check
        .mockResolvedValueOnce({
          // Default branch ref
          data: { object: { sha: 'abc123' } }
        });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 42,
          html_url: 'https://github.com/owner/repo/pull/42'
        }
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('created');
      expect(result.prNumber).toBe(42);
      expect(result.filesCreated).toContain('.github/workflows/ci.yml');
      expect(mockOctokit.rest.git.createRef).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo',
          path: '.github/workflows/ci.yml',
          branch: 'workflow-files-sync'
        })
      );
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalled();
    });

    test('should update workflow files when content differs', async () => {
      const newContent = 'name: CI\non: [push, pull_request]\njobs:\n  build:\n    runs-on: ubuntu-latest';
      const oldContent = 'name: CI\non: [push]\njobs:\n  build:\n    runs-on: ubuntu-latest';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with different content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-456',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef.mockRejectedValueOnce({ status: 404 }).mockResolvedValueOnce({
        data: { object: { sha: 'abc123' } }
      });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 43,
          html_url: 'https://github.com/owner/repo/pull/43'
        }
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('updated');
      expect(result.prNumber).toBe(43);
      expect(result.filesUpdated).toContain('.github/workflows/ci.yml');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          sha: 'file-sha-456'
        })
      );
    });

    test('should handle multiple workflow files', async () => {
      const ciContent = 'name: CI\non: [push]';
      const releaseContent = 'name: Release\non: [release]';

      mockFs.readFileSync.mockImplementation(path => {
        if (path.includes('ci.yml')) return ciContent;
        if (path.includes('release.yml')) return releaseContent;
        throw new Error('Unknown file');
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // Files do not exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 44,
          html_url: 'https://github.com/owner/repo/pull/44'
        }
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml', './workflows/release.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('created');
      expect(result.prNumber).toBe(44);
      expect(result.filesCreated).toContain('.github/workflows/ci.yml');
      expect(result.filesCreated).toContain('.github/workflows/release.yml');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledTimes(2);
    });

    test('should not create PR when all files are unchanged', async () => {
      const content = 'name: CI\non: [push]';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // File exists with same content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-789',
          content: Buffer.from(content).toString('base64')
        }
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('unchanged');
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
    });

    test('should update existing branch when branch already exists', async () => {
      const newContent = 'name: CI\non: [push, pull_request]';
      const oldContent = 'name: CI\non: [push]';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-777',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      // Branch already exists
      mockOctokit.rest.git.getRef
        .mockResolvedValueOnce({ data: { object: { sha: 'branch-sha-123' } } })
        .mockResolvedValueOnce({ data: { object: { sha: 'main-sha-456' } } });

      mockOctokit.rest.git.updateRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 45,
          html_url: 'https://github.com/owner/repo/pull/45'
        }
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('updated');
      expect(result.prNumber).toBe(45);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.updateRef).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ref: 'heads/workflow-files-sync',
        sha: 'main-sha-456',
        force: true
      });
    });

    test('should update existing PR when content differs', async () => {
      const newContent = 'name: CI\non: [push, pull_request]';
      const oldContent = 'name: CI\non: [push]';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // First call: check default branch, second call: check PR branch
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(oldContent).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
        data: { commit: { sha: 'new-commit-sha' } }
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('pr-updated');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          branch: 'workflow-files-sync',
          sha: 'file-sha-pr-branch'
        })
      );
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should return pr-updated-mixed when existing PR has files created and updated', async () => {
      const ciContent = 'name: CI\non: [push, pull_request]';
      const releaseContent = 'name: Release\non: [release]';
      const oldCiContent = 'name: CI\non: [push]';

      mockFs.readFileSync.mockImplementation(path => {
        if (path.includes('ci.yml')) return ciContent;
        if (path.includes('release.yml')) return releaseContent;
        throw new Error('Unknown file');
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // Mock getContent for default branch check and PR branch check
      // Default branch: ci.yml exists with old content, release.yml doesn't exist
      // PR branch: ci.yml exists with old content (needs update), release.yml doesn't exist (needs creation)
      mockOctokit.rest.repos.getContent.mockImplementation(({ path, ref }) => {
        if (path === '.github/workflows/ci.yml') {
          return Promise.resolve({
            data: {
              sha: ref === 'main' ? 'ci-sha-default' : 'ci-sha-pr',
              content: Buffer.from(oldCiContent).toString('base64')
            }
          });
        }
        // release.yml doesn't exist in default branch or PR branch
        const error = new Error('Not Found');
        error.status = 404;
        return Promise.reject(error);
      });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
        data: { commit: { sha: 'new-commit-sha' } }
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml', './workflows/release.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('pr-updated-mixed');
      expect(result.prNumber).toBe(50);
      expect(result.filesCreated).toContain('.github/workflows/release.yml');
      expect(result.filesUpdated).toContain('.github/workflows/ci.yml');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledTimes(2);
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should report pr-up-to-date when PR exists with same content', async () => {
      const content = 'name: CI\non: [push]';
      const oldContent = 'name: CI\non: [pull_request]';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // Default branch has old content, but PR branch already has the new content
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(content).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('pr-up-to-date');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(result.message).toContain('already has the latest');
      expect(result.message).toContain('PR #50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode for new file creation', async () => {
      const newContent = 'name: CI\non: [push]';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('would-create');
      expect(result.dryRun).toBe(true);
      expect(result.filesWouldCreate).toContain('.github/workflows/ci.yml');
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode for file update', async () => {
      const newContent = 'name: CI\non: [push, pull_request]';
      const oldContent = 'name: CI\non: [push]';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'existing-sha',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('would-update');
      expect(result.dryRun).toBe(true);
      expect(result.filesWouldUpdate).toContain('.github/workflows/ci.yml');
      expect(result.filesWouldCreate).toBeUndefined();
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode with multiple files', async () => {
      const ciContent = 'name: CI\non: [push]';
      const releaseContent = 'name: Release\non: [release]';

      mockFs.readFileSync.mockImplementation(path => {
        if (path.includes('ci.yml')) return ciContent;
        if (path.includes('release.yml')) return releaseContent;
        throw new Error('Unknown file');
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // Both files don't exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml', './workflows/release.yml'],
        'chore: sync workflows',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('would-create');
      expect(result.dryRun).toBe(true);
      expect(result.message).toBe('Would sync 2 file(s) via PR');
      expect(result.filesWouldCreate).toContain('.github/workflows/ci.yml');
      expect(result.filesWouldCreate).toContain('.github/workflows/release.yml');
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode with mixed create and update', async () => {
      const ciContent = 'name: CI\non: [push, pull_request]';
      const releaseContent = 'name: Release\non: [release]';
      const oldCiContent = 'name: CI\non: [push]';

      mockFs.readFileSync.mockImplementation(path => {
        if (path.includes('ci.yml')) return ciContent;
        if (path.includes('release.yml')) return releaseContent;
        throw new Error('Unknown file');
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // ci.yml exists with different content, release.yml does not exist
      mockOctokit.rest.repos.getContent.mockImplementation(({ path }) => {
        if (path === '.github/workflows/ci.yml') {
          return Promise.resolve({
            data: {
              sha: 'ci-sha',
              content: Buffer.from(oldCiContent).toString('base64')
            }
          });
        }
        const error = new Error('Not Found');
        error.status = 404;
        return Promise.reject(error);
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml', './workflows/release.yml'],
        'chore: sync workflows',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('would-create'); // would-create because at least one file is new
      expect(result.dryRun).toBe(true);
      expect(result.message).toBe('Would sync 2 file(s) via PR');
      expect(result.filesWouldCreate).toContain('.github/workflows/release.yml');
      expect(result.filesWouldUpdate).toContain('.github/workflows/ci.yml');
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle invalid repository format', async () => {
      const result = await syncWorkflowFiles(
        mockOctokit,
        'invalid-repo-format',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle empty workflow files array', async () => {
      const result = await syncWorkflowFiles(mockOctokit, 'owner/repo', [], 'chore: update workflow files', false);

      expect(result.success).toBe(false);
      expect(result.error).toBe('No workflow files specified');
    });

    test('should handle null workflow files array', async () => {
      const result = await syncWorkflowFiles(mockOctokit, 'owner/repo', null, 'chore: update workflow files', false);

      expect(result.success).toBe(false);
      expect(result.error).toBe('No workflow files specified');
    });

    test('should handle missing workflow file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./nonexistent.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read file at');
    });

    test('should handle API errors', async () => {
      setMockFileContent('name: CI');

      mockOctokit.rest.repos.get.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync workflow files');
    });

    test('should handle mixed create and update scenario', async () => {
      const ciContent = 'name: CI\non: [push, pull_request]';
      const releaseContent = 'name: Release\non: [release]';
      const oldCiContent = 'name: CI\non: [push]';

      mockFs.readFileSync.mockImplementation(path => {
        if (path.includes('ci.yml')) return ciContent;
        if (path.includes('release.yml')) return releaseContent;
        throw new Error('Unknown file');
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // ci.yml exists with different content, release.yml does not exist
      mockOctokit.rest.repos.getContent.mockImplementation(({ path }) => {
        if (path === '.github/workflows/ci.yml') {
          return Promise.resolve({
            data: {
              sha: 'ci-sha',
              content: Buffer.from(oldCiContent).toString('base64')
            }
          });
        }
        const error = new Error('Not Found');
        error.status = 404;
        return Promise.reject(error);
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 46,
          html_url: 'https://github.com/owner/repo/pull/46'
        }
      });

      const result = await syncWorkflowFiles(
        mockOctokit,
        'owner/repo',
        ['./workflows/ci.yml', './workflows/release.yml'],
        'chore: update workflow files',
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowFiles).toBe('mixed');
      expect(result.prNumber).toBe(46);
      expect(result.filesCreated).toContain('.github/workflows/release.yml');
      expect(result.filesUpdated).toContain('.github/workflows/ci.yml');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledTimes(2);
    });
  });

  describe('syncLabels', () => {
    const desired = { name: 'skip-release', color: 'ededed', description: 'Skip publishing' };

    beforeEach(() => {
      mockYaml.load.mockReturnValue({ labels: [desired] });
      mockOctokit.paginate.mockReset().mockResolvedValue([]);
      mockOctokit.rest.issues.createLabel.mockReset().mockResolvedValue({});
      mockOctokit.rest.issues.updateLabel.mockReset().mockResolvedValue({});
    });

    test('creates missing labels using paginated reads and never deletes unlisted labels', async () => {
      mockOctokit.paginate.mockResolvedValue([{ name: 'bug', color: 'ff0000' }]);
      const result = await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false);
      expect(mockOctokit.paginate).toHaveBeenCalledWith(mockOctokit.rest.issues.listLabelsForRepo, {
        owner: 'owner',
        repo: 'repo',
        per_page: 100
      });
      expect(mockOctokit.rest.issues.createLabel).toHaveBeenCalledWith({ owner: 'owner', repo: 'repo', ...desired });
      expect(result).toMatchObject({ success: true, labels: 'updated', created: ['skip-release'], updated: [] });
    });

    test('creates inline labels with consistent colors and leaves existing labels unchanged', async () => {
      mockOctokit.paginate.mockResolvedValue([{ name: 'NEEDS-REVIEW', color: 'ffffff', description: 'Existing' }]);
      const result = await syncLabels(mockOctokit, 'owner/repo', '', false, ' Urgent, urgent\nneeds-review,, ');
      expect(result).toMatchObject({ success: true, created: ['Urgent'], updated: [], unchanged: 1 });
      expect(mockOctokit.rest.issues.createLabel).toHaveBeenCalledTimes(1);
      expect(mockOctokit.rest.issues.createLabel).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        name: 'Urgent',
        color: 'f9d37c',
        description: ''
      });
      expect(mockOctokit.rest.issues.updateLabel).not.toHaveBeenCalled();

      await syncLabels(mockOctokit, 'owner/another', '', false, 'URGENT');
      expect(mockOctokit.rest.issues.createLabel).toHaveBeenLastCalledWith({
        owner: 'owner',
        repo: 'another',
        name: 'URGENT',
        color: 'f9d37c',
        description: ''
      });
    });

    test('uses file entries instead of matching inline names', async () => {
      mockYaml.load.mockReturnValue({ labels: [{ name: 'URGENT', color: 'abcdef', description: 'Managed' }] });
      mockOctokit.paginate.mockResolvedValue([{ name: 'Urgent', color: 'ffffff', description: 'Existing' }]);
      const result = await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false, 'urgent, needs-review');
      expect(result).toMatchObject({ created: ['needs-review'], updated: ['URGENT'], unchanged: 0 });
      expect(mockOctokit.rest.issues.updateLabel).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        name: 'Urgent',
        color: 'abcdef',
        description: 'Managed'
      });
      expect(mockOctokit.rest.issues.createLabel).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        name: 'needs-review',
        color: '905fe6',
        description: ''
      });
    });

    test('previews inline label creation without changing existing labels', async () => {
      mockOctokit.paginate.mockResolvedValue([{ name: 'Urgent', color: 'ffffff', description: 'Existing' }]);
      const result = await syncLabels(mockOctokit, 'owner/repo', '', true, 'urgent, needs-review');
      expect(result).toMatchObject({
        labels: 'would-update',
        created: ['needs-review'],
        updated: [],
        unchanged: 1
      });
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.updateLabel).not.toHaveBeenCalled();
    });

    test.each([
      ['a label name over 50 characters', 'x'.repeat(51), 'at most 50 characters'],
      ['a non-string array entry', ['valid', 42], 'labels must be a string or an array'],
      ['an unsupported input type', false, 'labels must be a string or an array']
    ])('rejects %s before making API calls', async (_description, input, error) => {
      const result = await syncLabels(mockOctokit, 'owner/repo', '', false, input);
      expect(result).toMatchObject({ success: false, error: expect.stringContaining(error) });
      expect(mockOctokit.paginate).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
    });

    test('validates the file before creating any inline labels', async () => {
      mockYaml.load.mockReturnValue({ labels: [{ name: 'bad', color: 'invalid' }] });
      const result = await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false, 'urgent');
      expect(result).toMatchObject({ success: false, error: expect.stringContaining('six-digit hex') });
      expect(mockOctokit.paginate).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
    });

    test('updates existing labels case-insensitively and explicitly clears descriptions', async () => {
      mockYaml.load.mockReturnValue({ labels: [{ ...desired, description: '' }] });
      mockOctokit.paginate.mockResolvedValue([{ ...desired, name: 'Skip-Release', color: 'ffffff' }]);
      await syncLabels(mockOctokit, 'owner/repo', 'labels.json', false);
      expect(mockOctokit.rest.issues.updateLabel).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        name: 'Skip-Release',
        color: 'ededed',
        description: ''
      });
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
    });

    test('preserves omitted descriptions and treats color casing as unchanged', async () => {
      mockYaml.load.mockReturnValue({ labels: [{ name: desired.name, color: 'EDEDED' }] });
      mockOctokit.paginate.mockResolvedValue([desired]);
      expect(await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false)).toMatchObject({ labels: 'unchanged' });
      mockOctokit.paginate.mockResolvedValue([{ ...desired, color: 'ffffff' }]);
      await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false);
      expect(mockOctokit.rest.issues.updateLabel).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        name: desired.name,
        color: 'ededed'
      });
    });

    test('previews creates and updates without writes', async () => {
      mockYaml.load.mockReturnValue({ labels: [desired, { name: 'other', color: 'abcdef' }] });
      mockOctokit.paginate.mockResolvedValue([{ ...desired, color: 'ffffff' }]);
      expect(await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', true)).toMatchObject({
        labels: 'would-update',
        created: ['other'],
        updated: ['skip-release']
      });
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.updateLabel).not.toHaveBeenCalled();
    });

    test.each([
      null,
      [],
      {},
      { labels: null },
      { labels: [null] },
      { labels: [desired, { ...desired, name: 'SKIP-RELEASE' }] },
      { labels: [{ ...desired, name: ' ' }] },
      { labels: [{ ...desired, color: '#ededed' }] },
      { labels: [{ ...desired, color: 123456 }] },
      { labels: [{ ...desired, description: null }] },
      { labels: [{ ...desired, description: 'a'.repeat(101) }] }
    ])('rejects invalid configurations before any API calls: %j', async config => {
      mockYaml.load.mockReturnValue(config);
      expect(await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false)).toMatchObject({ success: false });
      expect(mockOctokit.paginate).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
    });

    test('reports read and API errors rather than treating inaccessible labels as absent', async () => {
      mockFs.readFileSync.mockImplementationOnce(() => {
        throw new Error('missing file');
      });
      expect(await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false)).toMatchObject({
        success: false,
        error: expect.stringContaining('missing file')
      });
      mockOctokit.paginate.mockRejectedValueOnce({ status: 403, message: 'Forbidden' });
      expect(await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false)).toMatchObject({
        success: false,
        error: expect.stringContaining('Forbidden')
      });
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
    });

    test('reports label write failures', async () => {
      mockOctokit.rest.issues.createLabel.mockRejectedValueOnce(new Error('write denied'));
      expect(await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false)).toMatchObject({
        success: false,
        created: [],
        updated: [],
        error: expect.stringContaining('write denied')
      });
    });

    test('preserves labels successfully written before a later write fails', async () => {
      mockYaml.load.mockReturnValue({
        labels: [desired, { name: 'other', color: 'abcdef' }]
      });
      mockOctokit.rest.issues.createLabel.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('write denied'));

      expect(await syncLabels(mockOctokit, 'owner/repo', 'labels.yml', false)).toMatchObject({
        success: false,
        labels: 'updated',
        created: ['skip-release'],
        updated: [],
        error: expect.stringContaining('write denied')
      });
    });

    test('integrates labels-only input with outputs and summaries in dry-run', async () => {
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            repositories: 'owner/repo',
            'labels-file': 'labels.yml',
            'dry-run': 'true'
          })[name] || ''
      );
      await run();
      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(JSON.parse(mockCore.setOutput.mock.calls.find(([key]) => key === 'results')[1])[0]).toMatchObject({
        labelsSync: { labels: 'would-update' },
        subResults: [expect.objectContaining({ kind: 'labels-sync', status: 'changed' })]
      });
      expect(mockCore.summary.addTable.mock.calls[0][0].find(row => row[0] === 'owner/repo')[2]).toContain('labels');
    });

    test('accepts inline labels as the only setting and reports the planned changes', async () => {
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            repositories: 'owner/repo',
            labels: 'urgent, needs-review',
            'dry-run': 'true'
          })[name] || ''
      );
      await run();
      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(JSON.parse(mockCore.setOutput.mock.calls.find(([key]) => key === 'results')[1])[0]).toMatchObject({
        labelsSync: { labels: 'would-update', created: ['urgent', 'needs-review'] }
      });
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
    });

    test('allows label-only runs when repository settings are not readable', async () => {
      mockOctokit.paginate.mockResolvedValue([]);
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            repositories: 'owner/repo',
            labels: 'urgent'
          })[name] || ''
      );
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          archived: false,
          permissions: { admin: false, push: true, pull: true, triage: true }
        }
      });

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createLabel).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        name: 'urgent',
        color: 'f9d37c',
        description: ''
      });
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
    });

    test('counts partial label writes as changes and reports the failure as a warning', async () => {
      mockOctokit.paginate.mockResolvedValue([]);
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            repositories: 'owner/repo',
            labels: 'urgent, needs-review'
          })[name] || ''
      );
      mockOctokit.rest.issues.createLabel
        .mockReset()
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('write denied'));

      await run();

      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
      const result = JSON.parse(mockCore.setOutput.mock.calls.find(([key]) => key === 'results')[1])[0];
      expect(result.labelsSync).toMatchObject({ success: false, created: ['urgent'], updated: [] });
      expect(result.subResults).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ kind: 'labels-sync', status: 'changed', syncStatus: 'updated' }),
          expect.objectContaining({ kind: 'labels-sync', status: 'warning' })
        ])
      );
    });

    test('inherits and overrides inline and file settings independently for each repository', async () => {
      setupDefaultMocks();
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            'repositories-file': 'repos.yml',
            labels: 'Urgent, common',
            'labels-file': 'global.yml'
          })[name] || ''
      );
      setMockFileContent('repositories config', 'repos.yml');
      setMockYamlContent(
        {
          repos: [
            { repo: 'owner/inherit' },
            { repo: 'owner/custom', labels: ['Needs-review', 'risk,legal'], 'labels-file': '' },
            { repo: 'owner/file-only', labels: '' },
            { repo: 'owner/disabled', labels: '', 'labels-file': '' },
            { repo: 'owner/invalid', labels: [true], 'labels-file': '' }
          ]
        },
        'repositories config'
      );
      setMockFileContent('global labels', 'global.yml');
      setMockYamlContent({ labels: [{ name: 'COMMON', color: 'abcdef', description: 'Managed' }] }, 'global labels');

      await run();
      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(
        mockOctokit.rest.issues.createLabel.mock.calls.map(([args]) => [args.repo, args.name, args.color])
      ).toEqual([
        ['inherit', 'Urgent', 'f9d37c'],
        ['inherit', 'COMMON', 'abcdef'],
        ['custom', 'Needs-review', '905fe6'],
        ['custom', 'risk,legal', expect.stringMatching(/^[0-9a-f]{6}$/)],
        ['file-only', 'COMMON', 'abcdef']
      ]);
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('labels must be a string or an array'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      const results = JSON.parse(mockCore.setOutput.mock.calls.find(([key]) => key === 'results')[1]);
      expect(results.find(result => result.repository === 'owner/disabled').labelsSync).toBeUndefined();
      expect(results.find(result => result.repository === 'owner/invalid').labelsSync).toMatchObject({
        success: false
      });
    });

    test('applies labels from selector rules and lets later matching rules override them', async () => {
      setupDefaultMocks();
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            'repositories-file': 'rules.yml'
          })[name] || ''
      );
      setMockFileContent('rules config', 'rules.yml');
      setMockYamlContent(
        {
          owner: 'owner',
          rules: [
            { selector: { repos: ['one', 'two'] }, settings: { labels: 'urgent' } },
            { selector: { repos: ['two'] }, settings: { labels: ['needs-review'] } }
          ]
        },
        'rules config'
      );
      await run();
      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createLabel.mock.calls.map(([args]) => [args.repo, args.name])).toEqual([
        ['one', 'urgent'],
        ['two', 'needs-review']
      ]);
    });

    test('resolves labels-file against base-path', () => {
      expect(applyBasePathToRepoConfig({ 'labels-file': 'labels.yml' }, './config')).toEqual({
        'labels-file': 'config/labels.yml'
      });
    });

    test('inherits global files, applies per-repo base-path overrides, and disables sync with an empty override', async () => {
      setupDefaultMocks();
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            'repositories-file': 'repos.yml',
            'labels-file': 'global.yml'
          })[name] || ''
      );
      setMockFileContent('repositories config', 'repos.yml');
      setMockYamlContent(
        {
          'base-path': './config',
          repos: [
            { repo: 'owner/override', 'labels-file': 'custom.yml' },
            { repo: 'owner/inherit' },
            { repo: 'owner/disabled', 'labels-file': '' }
          ]
        },
        'repositories config'
      );
      setMockFileContent('custom labels', 'config/custom.yml');
      setMockFileContent('global labels', 'global.yml');
      setMockYamlContent({ labels: [desired] }, 'custom labels');
      setMockYamlContent({ labels: [{ name: 'global', color: 'abcdef' }] }, 'global labels');
      await run();
      expect(mockCore.setFailed).not.toHaveBeenCalled();
      expect(mockCore.warning).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createLabel.mock.calls.map(([args]) => [args.repo, args.name])).toEqual([
        ['override', 'skip-release'],
        ['inherit', 'global']
      ]);
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '1');
    });

    test('reports unchanged label syncs without changed counts', async () => {
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            repositories: 'owner/repo',
            'labels-file': 'labels.yml'
          })[name] || ''
      );
      mockOctokit.paginate.mockResolvedValue([desired]);
      await run();
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '1');
      expect(mockOctokit.rest.issues.createLabel).not.toHaveBeenCalled();
    });

    test('surfaces sync errors through warnings and result outputs', async () => {
      mockCore.getInput.mockImplementation(
        name =>
          ({
            'github-token': 'test-token',
            repositories: 'owner/repo',
            'labels-file': 'labels.yml'
          })[name] || ''
      );
      mockOctokit.paginate.mockRejectedValueOnce(new Error('Forbidden'));
      await run();
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Forbidden'));
      expect(mockCore.setOutput).toHaveBeenCalledWith('warning-repositories', '1');
      expect(JSON.parse(mockCore.setOutput.mock.calls.find(([key]) => key === 'results')[1])[0]).toMatchObject({
        labelsSync: { success: false, error: expect.stringContaining('Forbidden') },
        subResults: [expect.objectContaining({ kind: 'labels-sync', status: 'warning' })]
      });
    });
  });

  describe('syncAutolinks', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.listAutolinks.mockClear();
      mockOctokit.rest.repos.createAutolink.mockClear();
      mockOctokit.rest.repos.deleteAutolink.mockClear();
    });

    test('should create autolinks when none exist', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>',
            is_alphanumeric: false
          }
        ]
      };

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: [] });
      mockOctokit.rest.repos.createAutolink.mockResolvedValue({});

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('updated');
      expect(result.autolinksCreated).toContain('JIRA-');
      expect(mockOctokit.rest.repos.listAutolinks).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo'
      });
      expect(mockOctokit.rest.repos.createAutolink).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        key_prefix: 'JIRA-',
        url_template: 'https://jira.example.com/browse/JIRA-<num>',
        is_alphanumeric: false
      });
    });

    test('should delete autolinks not in config', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>',
            is_alphanumeric: false
          }
        ]
      };

      const existingAutolinks = [
        {
          id: 123,
          key_prefix: 'JIRA-',
          url_template: 'https://jira.example.com/browse/JIRA-<num>',
          is_alphanumeric: false
        },
        {
          id: 456,
          key_prefix: 'OLD-',
          url_template: 'https://old.example.com/<num>',
          is_alphanumeric: true
        }
      ];

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: existingAutolinks });
      mockOctokit.rest.repos.deleteAutolink.mockResolvedValue({});

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('updated');
      expect(result.autolinksDeleted).toContain('OLD-');
      expect(result.autolinksUnchanged).toBe(1);
      expect(mockOctokit.rest.repos.deleteAutolink).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        autolink_id: 456
      });
      expect(mockOctokit.rest.repos.createAutolink).not.toHaveBeenCalled();
    });

    test('should update autolink with same prefix but different settings', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira-new.example.com/browse/JIRA-<num>',
            is_alphanumeric: false
          }
        ]
      };

      const existingAutolinks = [
        {
          id: 123,
          key_prefix: 'JIRA-',
          url_template: 'https://jira-old.example.com/browse/JIRA-<num>',
          is_alphanumeric: false
        }
      ];

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: existingAutolinks });
      mockOctokit.rest.repos.deleteAutolink.mockResolvedValue({});
      mockOctokit.rest.repos.createAutolink.mockResolvedValue({});

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('updated');
      expect(result.autolinksDeleted).toContain('JIRA-');
      expect(result.autolinksCreated).toContain('JIRA-');
      expect(mockOctokit.rest.repos.deleteAutolink).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        autolink_id: 123
      });
      expect(mockOctokit.rest.repos.createAutolink).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        key_prefix: 'JIRA-',
        url_template: 'https://jira-new.example.com/browse/JIRA-<num>',
        is_alphanumeric: false
      });
    });

    test('should not change when autolinks are already up to date', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>',
            is_alphanumeric: false
          }
        ]
      };

      const existingAutolinks = [
        {
          id: 123,
          key_prefix: 'JIRA-',
          url_template: 'https://jira.example.com/browse/JIRA-<num>',
          is_alphanumeric: false
        }
      ];

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: existingAutolinks });

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('unchanged');
      expect(result.autolinksUnchanged).toBe(1);
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.repos.deleteAutolink).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createAutolink).not.toHaveBeenCalled();
    });

    test('should handle multiple autolinks', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>',
            is_alphanumeric: false
          },
          {
            key_prefix: 'TICKET-',
            url_template: 'https://tickets.example.com/view/<num>',
            is_alphanumeric: true
          }
        ]
      };

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: [] });
      mockOctokit.rest.repos.createAutolink.mockResolvedValue({});

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('updated');
      expect(result.autolinksCreated).toContain('JIRA-');
      expect(result.autolinksCreated).toContain('TICKET-');
      expect(mockOctokit.rest.repos.createAutolink).toHaveBeenCalledTimes(2);
    });

    test('should handle dry-run mode for creation', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>',
            is_alphanumeric: false
          }
        ]
      };

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: [] });

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', true);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('would-update');
      expect(result.dryRun).toBe(true);
      expect(result.autolinksWouldCreate).toContain('JIRA-');
      expect(mockOctokit.rest.repos.createAutolink).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.deleteAutolink).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode for deletion', async () => {
      const autolinksConfig = {
        autolinks: []
      };

      const existingAutolinks = [
        {
          id: 123,
          key_prefix: 'OLD-',
          url_template: 'https://old.example.com/<num>',
          is_alphanumeric: true
        }
      ];

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: existingAutolinks });

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', true);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('would-update');
      expect(result.dryRun).toBe(true);
      expect(result.autolinksWouldDelete).toContain('OLD-');
      expect(mockOctokit.rest.repos.createAutolink).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.deleteAutolink).not.toHaveBeenCalled();
    });

    test('should handle invalid repository format', async () => {
      const result = await syncAutolinks(mockOctokit, 'invalid-repo-format', './autolinks.json', false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle missing autolinks file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './nonexistent.json', false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read or parse autolinks file');
    });

    test('should handle invalid JSON in autolinks file', async () => {
      setMockFileContent('not valid json');

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read or parse autolinks file');
    });

    test('should handle missing autolinks array in config', async () => {
      setMockFileContent(JSON.stringify({ links: [] }));

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('must contain an "autolinks" array');
    });

    test('should handle missing required fields in autolink', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-'
            // Missing url_template
          }
        ]
      };

      setMockFileContent(JSON.stringify(autolinksConfig));

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('must have "key_prefix" and "url_template" fields');
    });

    test('should handle 404 error when listing autolinks', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>',
            is_alphanumeric: false
          }
        ]
      };

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockRejectedValue({ status: 404 });
      mockOctokit.rest.repos.createAutolink.mockResolvedValue({});

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('updated');
      expect(mockOctokit.rest.repos.createAutolink).toHaveBeenCalled();
    });

    test('should handle API errors', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>',
            is_alphanumeric: false
          }
        ]
      };

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync autolinks');
    });

    test('should default is_alphanumeric to true when not specified', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>'
            // is_alphanumeric not specified
          }
        ]
      };

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: [] });
      mockOctokit.rest.repos.createAutolink.mockResolvedValue({});

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(true);
      expect(mockOctokit.rest.repos.createAutolink).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        key_prefix: 'JIRA-',
        url_template: 'https://jira.example.com/browse/JIRA-<num>',
        is_alphanumeric: true
      });
    });

    test('should match autolink with default is_alphanumeric as unchanged', async () => {
      const autolinksConfig = {
        autolinks: [
          {
            key_prefix: 'JIRA-',
            url_template: 'https://jira.example.com/browse/JIRA-<num>'
            // is_alphanumeric not specified (defaults to true)
          }
        ]
      };

      const existingAutolinks = [
        {
          id: 123,
          key_prefix: 'JIRA-',
          url_template: 'https://jira.example.com/browse/JIRA-<num>',
          is_alphanumeric: true
        }
      ];

      setMockFileContent(JSON.stringify(autolinksConfig));
      mockOctokit.rest.repos.listAutolinks.mockResolvedValue({ data: existingAutolinks });

      const result = await syncAutolinks(mockOctokit, 'owner/repo', './autolinks.json', false);

      expect(result.success).toBe(true);
      expect(result.autolinks).toBe('unchanged');
      expect(mockOctokit.rest.repos.createAutolink).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.deleteAutolink).not.toHaveBeenCalled();
    });
  });

  describe('syncWorkflowPermissions', () => {
    const getRoute = 'GET /repos/{owner}/{repo}/actions/permissions/workflow';
    const putRoute = 'PUT /repos/{owner}/{repo}/actions/permissions/workflow';

    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.request.mockReset();
    });

    test('should update the settings that differ', async () => {
      mockOctokit.request.mockResolvedValue({
        data: { default_workflow_permissions: 'write', can_approve_pull_request_reviews: false }
      });

      const result = await syncWorkflowPermissions(
        mockOctokit,
        'owner/repo',
        { default_workflow_permissions: 'read', can_approve_pull_request_reviews: false },
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowPermissions).toBe('updated');
      expect(result.changes).toEqual([{ setting: 'default_workflow_permissions', from: 'write', to: 'read' }]);
      expect(result.message).toBe('Updated workflow permissions (actions-default-workflow-permissions: write → read)');
      expect(mockOctokit.request).toHaveBeenCalledWith(getRoute, { owner: 'owner', repo: 'repo' });
      expect(mockOctokit.request).toHaveBeenCalledWith(putRoute, {
        owner: 'owner',
        repo: 'repo',
        default_workflow_permissions: 'read'
      });
    });

    test('should not update when the settings match', async () => {
      mockOctokit.request.mockResolvedValue({
        data: { default_workflow_permissions: 'read', can_approve_pull_request_reviews: false }
      });

      const result = await syncWorkflowPermissions(
        mockOctokit,
        'owner/repo',
        { default_workflow_permissions: 'read', can_approve_pull_request_reviews: false },
        false
      );

      expect(result.success).toBe(true);
      expect(result.workflowPermissions).toBe('unchanged');
      expect(mockOctokit.request).not.toHaveBeenCalledWith(putRoute, expect.anything());
    });

    test('should leave settings that are not specified unchanged', async () => {
      mockOctokit.request.mockResolvedValue({
        data: { default_workflow_permissions: 'write', can_approve_pull_request_reviews: true }
      });

      const result = await syncWorkflowPermissions(
        mockOctokit,
        'owner/repo',
        { default_workflow_permissions: null, can_approve_pull_request_reviews: false },
        false
      );

      expect(result.workflowPermissions).toBe('updated');
      expect(mockOctokit.request).toHaveBeenCalledWith(putRoute, {
        owner: 'owner',
        repo: 'repo',
        can_approve_pull_request_reviews: false
      });
    });

    test('should preview changes in dry-run', async () => {
      mockOctokit.request.mockResolvedValue({
        data: { default_workflow_permissions: 'write', can_approve_pull_request_reviews: true }
      });

      const result = await syncWorkflowPermissions(
        mockOctokit,
        'owner/repo',
        { default_workflow_permissions: 'read', can_approve_pull_request_reviews: false },
        true
      );

      expect(result.success).toBe(true);
      expect(result.workflowPermissions).toBe('would-update');
      expect(result.message).toBe(
        'Would update workflow permissions (actions-default-workflow-permissions: write → read, actions-can-approve-pull-request-reviews: true → false)'
      );
      expect(mockOctokit.request).not.toHaveBeenCalledWith(putRoute, expect.anything());
    });

    test('should handle API errors', async () => {
      mockOctokit.request.mockRejectedValue(new Error('Conflict'));

      const result = await syncWorkflowPermissions(
        mockOctokit,
        'owner/repo',
        { default_workflow_permissions: 'read', can_approve_pull_request_reviews: null },
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to sync workflow permissions: Conflict');
    });

    test('should handle invalid repository format', async () => {
      const result = await syncWorkflowPermissions(
        mockOctokit,
        'invalid',
        { default_workflow_permissions: 'read', can_approve_pull_request_reviews: null },
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });
  });

  describe('syncActionsShaPinning', () => {
    const getRoute = 'GET /repos/{owner}/{repo}/actions/permissions';
    const putRoute = 'PUT /repos/{owner}/{repo}/actions/permissions';

    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.request.mockReset();
    });

    test('should require SHA pinning and keep the other Actions permissions', async () => {
      mockOctokit.request.mockResolvedValue({
        data: { enabled: true, allowed_actions: 'selected', sha_pinning_required: false }
      });

      const result = await syncActionsShaPinning(mockOctokit, 'owner/repo', true, false);

      expect(result.success).toBe(true);
      expect(result.actionsShaPinning).toBe('updated');
      expect(result.message).toBe('Changed to require SHA pinning for actions');
      expect(mockOctokit.request).toHaveBeenCalledWith(getRoute, { owner: 'owner', repo: 'repo' });
      expect(mockOctokit.request).toHaveBeenCalledWith(putRoute, {
        owner: 'owner',
        repo: 'repo',
        enabled: true,
        allowed_actions: 'selected',
        sha_pinning_required: true
      });
    });

    test('should not send allowed_actions when the API does not return it', async () => {
      mockOctokit.request.mockResolvedValue({ data: { enabled: false, sha_pinning_required: true } });

      const result = await syncActionsShaPinning(mockOctokit, 'owner/repo', false, false);

      expect(result.actionsShaPinning).toBe('updated');
      expect(result.message).toBe('Changed to no longer require SHA pinning for actions');
      expect(mockOctokit.request).toHaveBeenCalledWith(putRoute, {
        owner: 'owner',
        repo: 'repo',
        enabled: false,
        sha_pinning_required: false
      });
    });

    test('should not update when the setting matches', async () => {
      mockOctokit.request.mockResolvedValue({
        data: { enabled: true, allowed_actions: 'all', sha_pinning_required: true }
      });

      const result = await syncActionsShaPinning(mockOctokit, 'owner/repo', true, false);

      expect(result.success).toBe(true);
      expect(result.actionsShaPinning).toBe('unchanged');
      expect(mockOctokit.request).not.toHaveBeenCalledWith(putRoute, expect.anything());
    });

    test('should treat a missing sha_pinning_required as not required', async () => {
      mockOctokit.request.mockResolvedValue({ data: { enabled: true, allowed_actions: 'all' } });

      const result = await syncActionsShaPinning(mockOctokit, 'owner/repo', false, false);

      expect(result.actionsShaPinning).toBe('unchanged');
      expect(mockOctokit.request).not.toHaveBeenCalledWith(putRoute, expect.anything());
    });

    test('should preview the change in dry-run', async () => {
      mockOctokit.request.mockResolvedValue({
        data: { enabled: true, allowed_actions: 'all', sha_pinning_required: false }
      });

      const result = await syncActionsShaPinning(mockOctokit, 'owner/repo', true, true);

      expect(result.success).toBe(true);
      expect(result.actionsShaPinning).toBe('would-update');
      expect(result.message).toBe('Would require SHA pinning for actions');
      expect(mockOctokit.request).not.toHaveBeenCalledWith(putRoute, expect.anything());
    });

    test('should handle API errors', async () => {
      mockOctokit.request.mockRejectedValue(new Error('Conflict'));

      const result = await syncActionsShaPinning(mockOctokit, 'owner/repo', true, false);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to sync SHA pinning for actions: Conflict');
    });

    test('should handle invalid repository format', async () => {
      const result = await syncActionsShaPinning(mockOctokit, 'invalid', true, false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });
  });

  describe('normalizeExistingEnvironment', () => {
    test('should extract wait_timer from protection_rules', () => {
      const env = {
        name: 'production',
        protection_rules: [{ type: 'wait_timer', wait_timer: 15 }],
        deployment_branch_policy: null
      };
      const result = normalizeExistingEnvironment(env);
      expect(result.wait_timer).toBe(15);
      expect(result.name).toBe('production');
    });

    test('should extract reviewers from protection_rules', () => {
      const env = {
        name: 'production',
        protection_rules: [
          {
            type: 'required_reviewers',
            reviewers: [{ type: 'User', reviewer: { id: 123, login: 'user1' } }]
          }
        ],
        deployment_branch_policy: null
      };
      const result = normalizeExistingEnvironment(env);
      expect(result.reviewers).toEqual([{ type: 'User', id: 123 }]);
    });

    test('should handle missing protection_rules', () => {
      const env = { name: 'staging', deployment_branch_policy: null };
      const result = normalizeExistingEnvironment(env);
      expect(result.wait_timer).toBe(0);
      expect(result.reviewers).toEqual([]);
      expect(result.prevent_self_review).toBe(false);
    });

    test('should preserve deployment_branch_policy', () => {
      const env = {
        name: 'production',
        protection_rules: [],
        deployment_branch_policy: { protected_branches: true, custom_branch_policies: false }
      };
      const result = normalizeExistingEnvironment(env);
      expect(result.deployment_branch_policy).toEqual({
        protected_branches: true,
        custom_branch_policies: false
      });
    });
  });

  describe('normalizeDesiredEnvironment', () => {
    test('should normalize a fully specified environment', () => {
      const env = {
        name: 'production',
        wait_timer: 10,
        prevent_self_review: true,
        reviewers: [{ type: 'User', id: 123 }],
        deployment_branch_policy: { protected_branches: true, custom_branch_policies: false }
      };
      const result = normalizeDesiredEnvironment(env);
      expect(result).toEqual(env);
    });

    test('should default missing fields', () => {
      const env = { name: 'staging' };
      const result = normalizeDesiredEnvironment(env);
      expect(result.wait_timer).toBe(0);
      expect(result.prevent_self_review).toBe(false);
      expect(result.reviewers).toEqual([]);
      expect(result.deployment_branch_policy).toBeNull();
    });
  });

  describe('environmentsEqual', () => {
    test('should return true for equal environments', () => {
      const a = {
        wait_timer: 10,
        prevent_self_review: true,
        reviewers: [{ type: 'User', id: 123 }],
        deployment_branch_policy: { protected_branches: true, custom_branch_policies: false }
      };
      expect(environmentsEqual(a, { ...a })).toBe(true);
    });

    test('should return false when wait_timer differs', () => {
      const a = { wait_timer: 10, prevent_self_review: false, reviewers: [], deployment_branch_policy: null };
      const b = { wait_timer: 20, prevent_self_review: false, reviewers: [], deployment_branch_policy: null };
      expect(environmentsEqual(a, b)).toBe(false);
    });

    test('should return false when reviewers differ', () => {
      const a = {
        wait_timer: 0,
        prevent_self_review: false,
        reviewers: [{ type: 'User', id: 123 }],
        deployment_branch_policy: null
      };
      const b = {
        wait_timer: 0,
        prevent_self_review: false,
        reviewers: [{ type: 'Team', id: 456 }],
        deployment_branch_policy: null
      };
      expect(environmentsEqual(a, b)).toBe(false);
    });
  });

  describe('syncEnvironments', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.request.mockClear();
    });

    test('should create environments when none exist', async () => {
      const envConfig = {
        environments: [{ name: 'production', wait_timer: 10 }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return { data: { environments: [] } };
        }
        if (route === 'PUT /repos/{owner}/{repo}/environments/{environment_name}') {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(result.environments).toBe('updated');
      expect(result.environmentsCreated).toContain('production');
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'PUT /repos/{owner}/{repo}/environments/{environment_name}',
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo',
          environment_name: 'production',
          wait_timer: 10
        })
      );
    });

    test('should update environments with different settings', async () => {
      const envConfig = {
        environments: [{ name: 'production', wait_timer: 20 }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'production',
                  protection_rules: [{ type: 'wait_timer', wait_timer: 10 }],
                  deployment_branch_policy: null
                }
              ]
            }
          };
        }
        if (route === 'PUT /repos/{owner}/{repo}/environments/{environment_name}') {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(result.environments).toBe('updated');
      expect(result.environmentsUpdated).toContain('production');
    });

    test('should report unchanged when environments match', async () => {
      const envConfig = {
        environments: [{ name: 'staging' }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'staging',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                }
              ]
            }
          };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(result.environments).toBe('unchanged');
      expect(result.environmentsUnchanged).toBe(1);
    });

    test('should delete unmanaged environments when flag is set', async () => {
      const envConfig = {
        environments: [{ name: 'production' }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'production',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                },
                {
                  name: 'old-env',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                }
              ]
            }
          };
        }
        if (route === 'PUT /repos/{owner}/{repo}/environments/{environment_name}') {
          return {};
        }
        if (route === 'DELETE /repos/{owner}/{repo}/environments/{environment_name}') {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, true, false);

      expect(result.success).toBe(true);
      expect(result.environments).toBe('updated');
      expect(result.environmentsDeleted).toContain('old-env');
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}',
        expect.objectContaining({ environment_name: 'old-env' })
      );
    });

    test('should not delete unmanaged environments when flag is false', async () => {
      const envConfig = {
        environments: [{ name: 'production' }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'production',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                },
                {
                  name: 'old-env',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                }
              ]
            }
          };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(result.environments).toBe('unchanged');
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}',
        expect.anything()
      );
    });

    test('should handle dry-run mode', async () => {
      const envConfig = {
        environments: [{ name: 'production', wait_timer: 10 }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return { data: { environments: [] } };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, true);

      expect(result.success).toBe(true);
      expect(result.environments).toBe('would-update');
      expect(result.environmentsWouldCreate).toContain('production');
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'PUT /repos/{owner}/{repo}/environments/{environment_name}',
        expect.anything()
      );
    });

    test('should return error for invalid repository format', async () => {
      const result = await syncEnvironments(mockOctokit, 'invalid', [{ name: 'prod' }], false, false);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should return error for environment missing name', async () => {
      const result = await syncEnvironments(mockOctokit, 'owner/repo', [{ wait_timer: 10 }], false, false);
      expect(result.success).toBe(false);
      expect(result.error).toContain('must have a "name" field');
    });

    test('parseEnvironmentsConfig should parse inline names', () => {
      const result = parseEnvironmentsConfig('production, staging, dev', null);
      expect(result).toEqual([
        { name: 'production', _nameOnly: true },
        { name: 'staging', _nameOnly: true },
        { name: 'dev', _nameOnly: true }
      ]);
    });

    test('parseEnvironmentsConfig should parse YAML file', () => {
      setMockFileContent('environments...');
      setMockYamlContent({
        environments: [{ name: 'production', wait_timer: 10 }, { name: 'staging' }]
      });

      const result = parseEnvironmentsConfig(null, './environments.yml');
      expect(result).toEqual([{ name: 'production', wait_timer: 10 }, { name: 'staging' }]);
    });

    test('parseEnvironmentsConfig should merge inline and file (file overrides)', () => {
      setMockFileContent('environments...');
      setMockYamlContent({
        environments: [{ name: 'production', wait_timer: 10 }]
      });

      const result = parseEnvironmentsConfig('production, staging', './environments.yml');
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({ name: 'production', wait_timer: 10 });
      expect(result[1]).toEqual({ name: 'staging', _nameOnly: true });
    });

    test('parseEnvironmentsConfig should throw for file with no environments', () => {
      setMockFileContent('invalid...');
      setMockYamlContent({ invalid: true });

      expect(() => parseEnvironmentsConfig(null, './envs.yml')).toThrow('must contain');
    });

    test('should handle API 404 for listing environments', async () => {
      const envConfig = {
        environments: [{ name: 'production' }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          const error = new Error('Not Found');
          error.status = 404;
          throw error;
        }
        if (route === 'PUT /repos/{owner}/{repo}/environments/{environment_name}') {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);
      expect(result.success).toBe(true);
      expect(result.environmentsCreated).toContain('production');
    });

    test('should handle API errors', async () => {
      const envConfig = {
        environments: [{ name: 'production' }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          const error = new Error('Rate limit exceeded');
          error.status = 429;
          throw error;
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync environments');
    });

    test('should pass reviewers and deployment_branch_policy to API', async () => {
      const envConfig = {
        environments: [
          {
            name: 'production',
            wait_timer: 5,
            prevent_self_review: true,
            reviewers: [{ type: 'User', id: 123 }],
            deployment_branch_policy: { protected_branches: true, custom_branch_policies: false }
          }
        ]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return { data: { environments: [] } };
        }
        if (route === 'PUT /repos/{owner}/{repo}/environments/{environment_name}') {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'PUT /repos/{owner}/{repo}/environments/{environment_name}',
        expect.objectContaining({
          environment_name: 'production',
          wait_timer: 5,
          prevent_self_review: true,
          reviewers: [{ type: 'User', id: 123 }],
          deployment_branch_policy: { protected_branches: true, custom_branch_policies: false }
        })
      );
    });

    test('should not update existing environments in simple mode (name-only)', async () => {
      // Inline environments have _nameOnly flag - should only create, not update
      const testEnvironments = [
        { name: 'production', _nameOnly: true },
        { name: 'new-env', _nameOnly: true }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'production',
                  protection_rules: [{ type: 'wait_timer', wait_timer: 30 }],
                  deployment_branch_policy: null
                }
              ]
            }
          };
        }
        if (route === 'PUT /repos/{owner}/{repo}/environments/{environment_name}') {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(result.environmentsCreated).toEqual(['new-env']);
      // production should NOT be updated even though settings differ
      expect(result.environmentsUpdated ?? []).toEqual([]);
      expect(result.environmentsUnchanged).toBe(1);
    });

    test('should handle multiple environments with mixed create/update/delete', async () => {
      const envConfig = {
        environments: [{ name: 'production', wait_timer: 10 }, { name: 'staging' }, { name: 'new-env' }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'production',
                  protection_rules: [{ type: 'wait_timer', wait_timer: 5 }],
                  deployment_branch_policy: null
                },
                {
                  name: 'staging',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                },
                {
                  name: 'old-env',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                }
              ]
            }
          };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, true, false);

      expect(result.success).toBe(true);
      expect(result.environments).toBe('updated');
      expect(result.environmentsUpdated).toContain('production');
      expect(result.environmentsCreated).toContain('new-env');
      expect(result.environmentsDeleted).toContain('old-env');
      expect(result.environmentsUnchanged).toBe(1);
    });

    test('should handle dry-run with delete-unmanaged', async () => {
      const envConfig = {
        environments: [{ name: 'production' }]
      };

      const testEnvironments = envConfig.environments;
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'production',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                },
                {
                  name: 'old-env',
                  protection_rules: [],
                  deployment_branch_policy: null,
                  prevent_self_review: false
                }
              ]
            }
          };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, true, true);

      expect(result.success).toBe(true);
      expect(result.environments).toBe('would-update');
      expect(result.environmentsWouldDelete).toContain('old-env');
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}',
        expect.anything()
      );
    });

    test('should sync deployment protection rules - create and delete', async () => {
      const testEnvironments = [
        {
          name: 'production',
          deployment_protection_rules: [{ app: 'gate-app' }]
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [{ name: 'production', protection_rules: [], deployment_branch_policy: null }]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules/apps') {
          return {
            data: {
              available_custom_deployment_protection_rule_integrations: [
                { id: 42, slug: 'gate-app' },
                { id: 99, slug: 'other-app' }
              ]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules') {
          return {
            data: {
              custom_deployment_protection_rules: [{ id: 1, app: { id: 99, slug: 'other-app' } }]
            }
          };
        }
        if (route === 'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules') {
          return {};
        }
        if (
          route ===
          'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules/{protection_rule_id}'
        ) {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules',
        expect.objectContaining({ integration_id: 42 })
      );
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules/{protection_rule_id}',
        expect.objectContaining({ protection_rule_id: 1 })
      );
    });

    test('should preview deployment protection rules in dry-run', async () => {
      const testEnvironments = [
        {
          name: 'staging',
          deployment_protection_rules: [{ app: 'gate-app' }]
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [{ name: 'staging', protection_rules: [], deployment_branch_policy: null }]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules/apps') {
          return {
            data: {
              available_custom_deployment_protection_rule_integrations: [{ id: 42, slug: 'gate-app' }]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules') {
          return { data: { custom_deployment_protection_rules: [] } };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, true);

      expect(result.success).toBe(true);
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules',
        expect.anything()
      );
      expect(result.protectionRuleSubResults.length).toBeGreaterThan(0);
    });

    test('should warn when deployment protection rule app not found', async () => {
      const testEnvironments = [
        {
          name: 'production',
          deployment_protection_rules: [{ app: 'nonexistent-app' }]
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [{ name: 'production', protection_rules: [], deployment_branch_policy: null }]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules/apps') {
          return { data: { available_custom_deployment_protection_rule_integrations: [] } };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules') {
          return { data: { custom_deployment_protection_rules: [] } };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(result.protectionRuleSubResults.some(s => s.status === 'warning')).toBe(true);
    });

    test('should sync custom branch name patterns - create and delete', async () => {
      const testEnvironments = [
        {
          name: 'staging',
          deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
          branch_name_patterns: ['main', 'release/*']
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'staging',
                  protection_rules: [],
                  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
                }
              ]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies') {
          return {
            data: {
              branch_policies: [
                { id: 1, name: 'main' },
                { id: 2, name: 'hotfix/*' }
              ]
            }
          };
        }
        if (route === 'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies') {
          return {};
        }
        if (
          route ===
          'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}'
        ) {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      // Should create release/* (missing) and delete hotfix/* (unmanaged)
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies',
        expect.objectContaining({ name: 'release/*' })
      );
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}',
        expect.objectContaining({ branch_policy_id: 2 })
      );
      // Should NOT delete main (it exists and is desired)
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}',
        expect.objectContaining({ branch_policy_id: 1 })
      );
    });

    test('should sync custom tag name patterns and match policies by type', async () => {
      const testEnvironments = [
        {
          name: 'pypi',
          deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
          branch_name_patterns: ['main'],
          tag_name_patterns: ['v*', 'release-*']
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'pypi',
                  protection_rules: [],
                  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
                }
              ]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies') {
          return {
            data: {
              branch_policies: [
                { id: 1, name: 'main', type: 'branch' },
                // same name as a desired tag pattern, but a branch policy: must be replaced
                { id: 2, name: 'v*', type: 'branch' },
                { id: 3, name: 'release-*', type: 'tag' },
                { id: 4, name: 'old-*', type: 'tag' }
              ]
            }
          };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      const postRoute = 'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies';
      const deleteRoute =
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}';
      const posts = mockOctokit.request.mock.calls.filter(([route]) => route === postRoute);
      const deletes = mockOctokit.request.mock.calls.filter(([route]) => route === deleteRoute);

      // Only the missing tag policy is created, with its type
      expect(posts).toHaveLength(1);
      expect(posts[0][1]).toEqual(expect.objectContaining({ name: 'v*', type: 'tag' }));
      // The branch policy "v*" and the unmanaged tag policy "old-*" are removed
      expect(deletes.map(([, params]) => params.branch_policy_id).sort()).toEqual([2, 4]);
    });

    test('should send type "branch" for branch patterns and treat policies without type as branch', async () => {
      const testEnvironments = [
        {
          name: 'staging',
          deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
          branch_name_patterns: ['main', 'release/*']
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'staging',
                  protection_rules: [],
                  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
                }
              ]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies') {
          return { data: { branch_policies: [{ id: 1, name: 'main' }] } };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      const posts = mockOctokit.request.mock.calls.filter(
        ([route]) => route === 'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies'
      );
      expect(posts).toHaveLength(1);
      expect(posts[0][1]).toEqual(expect.objectContaining({ name: 'release/*', type: 'branch' }));
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}',
        expect.anything()
      );
    });

    test('should remove existing tag policies when tag_name_patterns is omitted', async () => {
      const testEnvironments = [
        {
          name: 'staging',
          deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
          branch_name_patterns: ['main']
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'staging',
                  protection_rules: [],
                  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
                }
              ]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies') {
          return {
            data: {
              branch_policies: [
                { id: 1, name: 'main', type: 'branch' },
                { id: 2, name: 'v*', type: 'tag' }
              ]
            }
          };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, true);

      expect(result.success).toBe(true);
      expect(result.branchPolicySubResults).toEqual([
        expect.objectContaining({ status: 'changed', message: 'Would remove tag policy "v*" from staging' })
      ]);
      // dry-run: nothing is written
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}',
        expect.anything()
      );
    });

    test.each([
      ['branch', 'tag'],
      ['tag', 'branch']
    ])('should preserve invalid %s patterns while syncing valid %s patterns', async (invalidType, validType) => {
      const testEnvironments = [
        {
          name: 'staging',
          deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
          [`${invalidType}_name_patterns`]: [null, ' '],
          [`${validType}_name_patterns`]: ['release-*']
        }
      ];
      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'staging',
                  protection_rules: [],
                  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
                }
              ]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies') {
          return {
            data: {
              branch_policies: [
                { id: 1, name: 'keep-*', type: invalidType },
                { id: 2, name: 'old-*', type: validType }
              ]
            }
          };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining(`All ${invalidType} name patterns for staging were invalid`)
      );
      expect(result.branchPolicySubResults).toContainEqual(
        expect.objectContaining({ status: 'warning', message: expect.stringContaining(`All ${invalidType}`) })
      );
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies',
        expect.objectContaining({ name: 'release-*', type: validType })
      );
      const deletions = mockOctokit.request.mock.calls.filter(([route]) => route.startsWith('DELETE '));
      expect(deletions).toHaveLength(1);
      expect(deletions[0][1].branch_policy_id).toBe(2);
    });

    test('should warn and skip policy sync when tag_name_patterns is not an array', async () => {
      const testEnvironments = [
        {
          name: 'pypi',
          deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
          tag_name_patterns: 'v*'
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'pypi',
                  protection_rules: [],
                  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
                }
              ]
            }
          };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Invalid tag_name_patterns'));
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies',
        expect.anything()
      );
    });

    test('should preview branch policy changes in dry-run', async () => {
      const testEnvironments = [
        {
          name: 'staging',
          deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
          branch_name_patterns: ['main']
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'staging',
                  protection_rules: [],
                  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
                }
              ]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies') {
          return { data: { branch_policies: [{ id: 1, name: 'old-branch' }] } };
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, true);

      expect(result.success).toBe(true);
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'POST /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies',
        expect.anything()
      );
      expect(mockOctokit.request).not.toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}',
        expect.anything()
      );
      expect(result.branchPolicySubResults.length).toBeGreaterThan(0);
    });

    test('should delete all branch patterns when custom_branch_policies is true but patterns omitted', async () => {
      const testEnvironments = [
        {
          name: 'staging',
          deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
          // no branch_name_patterns — should delete existing
        }
      ];

      mockOctokit.request.mockImplementation(route => {
        if (route === 'GET /repos/{owner}/{repo}/environments') {
          return {
            data: {
              environments: [
                {
                  name: 'staging',
                  protection_rules: [],
                  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true }
                }
              ]
            }
          };
        }
        if (route === 'GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies') {
          return { data: { branch_policies: [{ id: 1, name: 'old-pattern' }] } };
        }
        if (
          route ===
          'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}'
        ) {
          return {};
        }
        return {};
      });

      const result = await syncEnvironments(mockOctokit, 'owner/repo', testEnvironments, false, false);

      expect(result.success).toBe(true);
      expect(mockOctokit.request).toHaveBeenCalledWith(
        'DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}',
        expect.objectContaining({ branch_policy_id: 1 })
      );
    });
  });

  describe('syncGitignore', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
    });

    test('should create .gitignore when it does not exist', async () => {
      const testContent = 'node_modules/\n.env\n';

      setMockFileContent(testContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // File does not exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 42, html_url: 'https://github.com/owner/repo/pull/42' }
      });

      const result = await syncGitignore(mockOctokit, 'owner/repo', './.gitignore', 'chore: add .gitignore', false);

      expect(result.success).toBe(true);
      expect(result.gitignore).toBe('created');
      expect(result.prNumber).toBe(42);
      expect(mockOctokit.rest.git.createRef).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo',
          path: '.gitignore',
          branch: 'gitignore-sync'
        })
      );
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalled();
    });

    test('should update .gitignore when content differs', async () => {
      const newContent = 'node_modules/\n.env\ndist/\n';
      const oldContent = 'node_modules/\n.env\n';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // File exists with different content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-456',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 43, html_url: 'https://github.com/owner/repo/pull/43' }
      });

      const result = await syncGitignore(mockOctokit, 'owner/repo', './.gitignore', 'chore: update .gitignore', false);

      expect(result.success).toBe(true);
      expect(result.gitignore).toBe('updated');
      expect(result.prNumber).toBe(43);
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({ sha: 'file-sha-456' })
      );
    });

    test('should preserve repo-specific content after marker', async () => {
      const newContent = 'node_modules/\n.env\n';
      const marker = '# Repository-specific entries (preserved during sync)';
      const repoSpecific = `${marker}\n# Custom entries\n*.custom\n`;
      const oldContent = `node_modules/\nold-entry/\n${repoSpecific}`;

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // File exists with repo-specific content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-789',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 44, html_url: 'https://github.com/owner/repo/pull/44' }
      });

      const result = await syncGitignore(mockOctokit, 'owner/repo', './.gitignore', 'chore: update .gitignore', false);

      expect(result.success).toBe(true);
      // Verify repo-specific content is preserved
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.any(String)
        })
      );
      // Decode and verify the content includes the repo-specific marker
      const call = mockOctokit.rest.repos.createOrUpdateFileContents.mock.calls[0][0];
      const content = Buffer.from(call.content, 'base64').toString('utf8');
      expect(content).toContain(marker);
      expect(content).toContain('*.custom');
    });

    test('should not create PR when content is unchanged', async () => {
      const content = 'node_modules/\n.env\n';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // File exists with same content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-999',
          content: Buffer.from(content).toString('base64')
        }
      });

      const result = await syncGitignore(mockOctokit, 'owner/repo', './.gitignore', 'chore: update .gitignore', false);

      expect(result.success).toBe(true);
      expect(result.gitignore).toBe('unchanged');
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
    });

    test('should update existing PR when content differs', async () => {
      const newContent = 'node_modules/\n.env\ndist/\n';
      const oldContent = 'node_modules/\n.env\n';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // First call: check default branch, second call: check PR branch
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(oldContent).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [{ number: 50, html_url: 'https://github.com/owner/repo/pull/50' }]
      });

      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
        data: { commit: { sha: 'new-commit-sha' } }
      });

      const result = await syncGitignore(mockOctokit, 'owner/repo', './.gitignore', 'chore: update .gitignore', false);

      expect(result.success).toBe(true);
      expect(result.gitignore).toBe('pr-updated');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          branch: 'gitignore-sync',
          sha: 'file-sha-pr-branch'
        })
      );
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should report pr-up-to-date when PR exists with same content', async () => {
      const content = 'node_modules/\n.env\n';
      const oldContent = 'node_modules/\n';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // Default branch has old content, but PR branch already has the new content
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(content).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [{ number: 50, html_url: 'https://github.com/owner/repo/pull/50' }]
      });

      const result = await syncGitignore(mockOctokit, 'owner/repo', './.gitignore', 'chore: update .gitignore', false);

      expect(result.success).toBe(true);
      expect(result.gitignore).toBe('pr-up-to-date');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(result.message).toContain('already has the latest');
      expect(result.message).toContain('PR #50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode', async () => {
      const newContent = 'node_modules/\n.env\n';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });

      // No existing PR
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      const result = await syncGitignore(
        mockOctokit,
        'owner/repo',
        './.gitignore',
        'chore: add .gitignore',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.gitignore).toBe('would-create');
      expect(result.dryRun).toBe(true);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle invalid repository format', async () => {
      const result = await syncGitignore(
        mockOctokit,
        'invalid-repo-format',
        './.gitignore',
        'chore: update .gitignore',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle missing .gitignore file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncGitignore(
        mockOctokit,
        'owner/repo',
        './nonexistent.gitignore',
        'chore: update .gitignore',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read file');
      expect(result.error).toContain('.gitignore');
    });

    test('should handle API errors', async () => {
      setMockFileContent('node_modules/\n');

      mockOctokit.rest.repos.get.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncGitignore(mockOctokit, 'owner/repo', './.gitignore', 'chore: update .gitignore', false);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync .gitignore');
    });
  });

  describe('syncCopilotInstructions', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
      mockOctokit.rest.pulls.update.mockClear();
    });

    test('should create copilot-instructions.md when it does not exist', async () => {
      const testContent = '# GitHub Copilot Instructions\n\nPlease follow our coding standards.';

      setMockFileContent(testContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File does not exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 }) // Branch check
        .mockResolvedValueOnce({
          // Default branch ref
          data: { object: { sha: 'abc123' } }
        });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 42,
          html_url: 'https://github.com/owner/repo/pull/42'
        }
      });

      const result = await syncCopilotInstructions(
        mockOctokit,
        'owner/repo',
        './copilot-instructions.md',
        'chore: add copilot-instructions.md',
        false
      );

      expect(result.success).toBe(true);
      expect(result.copilotInstructions).toBe('created');
      expect(result.prNumber).toBe(42);
      expect(mockOctokit.rest.git.createRef).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo',
          path: '.github/copilot-instructions.md',
          branch: 'copilot-instructions-md-sync'
        })
      );
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalled();
    });

    test('should update copilot-instructions.md when content differs', async () => {
      const newContent = '# GitHub Copilot Instructions\n\nUpdated coding standards.';
      const oldContent = '# GitHub Copilot Instructions\n\nOld coding standards.';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with different content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-456',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef.mockRejectedValueOnce({ status: 404 }).mockResolvedValueOnce({
        data: { object: { sha: 'abc123' } }
      });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 43,
          html_url: 'https://github.com/owner/repo/pull/43'
        }
      });

      const result = await syncCopilotInstructions(
        mockOctokit,
        'owner/repo',
        './copilot-instructions.md',
        'chore: update copilot-instructions.md',
        false
      );

      expect(result.success).toBe(true);
      expect(result.copilotInstructions).toBe('updated');
      expect(result.prNumber).toBe(43);
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          sha: 'file-sha-456'
        })
      );
    });

    test('should not create PR when content is unchanged', async () => {
      const content = '# GitHub Copilot Instructions\n\nCoding standards.';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with same content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-789',
          content: Buffer.from(content).toString('base64')
        }
      });

      const result = await syncCopilotInstructions(
        mockOctokit,
        'owner/repo',
        './copilot-instructions.md',
        'chore: update copilot-instructions.md',
        false
      );

      expect(result.success).toBe(true);
      expect(result.copilotInstructions).toBe('unchanged');
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
    });

    test('should update existing PR when content differs', async () => {
      const newContent = '# GitHub Copilot Instructions\n\nUpdated standards.';
      const oldContent = '# GitHub Copilot Instructions\n\nOld standards.';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // First call: check default branch, second call: check PR branch
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(oldContent).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
        data: { commit: { sha: 'new-commit-sha' } }
      });

      const result = await syncCopilotInstructions(
        mockOctokit,
        'owner/repo',
        './copilot-instructions.md',
        'chore: update copilot-instructions.md',
        false
      );

      expect(result.success).toBe(true);
      expect(result.copilotInstructions).toBe('pr-updated');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          branch: 'copilot-instructions-md-sync',
          sha: 'file-sha-pr-branch'
        })
      );
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should report pr-up-to-date when PR exists with same content', async () => {
      const content = '# GitHub Copilot Instructions\n\nSame standards.';
      const oldContent = '# GitHub Copilot Instructions\n\nOld standards.';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // Default branch has old content, but PR branch already has the new content
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(oldContent).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-pr-branch',
            content: Buffer.from(content).toString('base64')
          }
        });

      // Existing PR found
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 50,
            html_url: 'https://github.com/owner/repo/pull/50'
          }
        ]
      });

      const result = await syncCopilotInstructions(
        mockOctokit,
        'owner/repo',
        './copilot-instructions.md',
        'chore: update copilot-instructions.md',
        false
      );

      expect(result.success).toBe(true);
      expect(result.copilotInstructions).toBe('pr-up-to-date');
      expect(result.prNumber).toBe(50);
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/50');
      expect(result.message).toContain('already has the latest');
      expect(result.message).toContain('PR #50');
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode', async () => {
      const newContent = '# GitHub Copilot Instructions\n\nNew standards.';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      // No existing PR
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      const result = await syncCopilotInstructions(
        mockOctokit,
        'owner/repo',
        './copilot-instructions.md',
        'chore: add copilot-instructions.md',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.copilotInstructions).toBe('would-create');
      expect(result.dryRun).toBe(true);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle invalid repository format', async () => {
      const result = await syncCopilotInstructions(
        mockOctokit,
        'invalid-repo-format',
        './copilot-instructions.md',
        'chore: update copilot-instructions.md',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle missing copilot-instructions.md file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncCopilotInstructions(
        mockOctokit,
        'owner/repo',
        './nonexistent.md',
        'chore: update copilot-instructions.md',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read file at');
      expect(result.error).toContain('copilot-instructions.md');
    });

    test('should handle API errors', async () => {
      setMockFileContent('# Copilot Instructions');

      mockOctokit.rest.repos.get.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncCopilotInstructions(
        mockOctokit,
        'owner/repo',
        './copilot-instructions.md',
        'chore: update copilot-instructions.md',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync copilot-instructions.md');
    });
  });

  describe('syncCodeowners', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
      mockOctokit.rest.pulls.update.mockClear();
    });

    test('should create CODEOWNERS when it does not exist', async () => {
      const testContent = '# CODEOWNERS\n* @owner/team';

      setMockFileContent(testContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File does not exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 }) // Branch check
        .mockResolvedValueOnce({
          // Default branch ref
          data: { object: { sha: 'abc123' } }
        });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 42,
          html_url: 'https://github.com/owner/repo/pull/42'
        }
      });

      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS',
        '.github/CODEOWNERS',
        'chore: add CODEOWNERS',
        false
      );

      expect(result.success).toBe(true);
      expect(result.codeowners).toBe('created');
      expect(result.prNumber).toBe(42);
      expect(mockOctokit.rest.git.createRef).toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          owner: 'owner',
          repo: 'repo',
          path: '.github/CODEOWNERS',
          branch: 'codeowners-sync'
        })
      );
      expect(mockOctokit.rest.pulls.create).toHaveBeenCalled();
    });

    test('should update CODEOWNERS when content differs', async () => {
      const newContent = '# CODEOWNERS\n* @owner/new-team';
      const oldContent = '# CODEOWNERS\n* @owner/old-team';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with different content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-456',
          content: Buffer.from(oldContent).toString('base64')
        }
      });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef.mockRejectedValueOnce({ status: 404 }).mockResolvedValueOnce({
        data: { object: { sha: 'abc123' } }
      });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 43,
          html_url: 'https://github.com/owner/repo/pull/43'
        }
      });

      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS',
        '.github/CODEOWNERS',
        'chore: update CODEOWNERS',
        false
      );

      expect(result.success).toBe(true);
      expect(result.codeowners).toBe('updated');
      expect(result.prNumber).toBe(43);
    });

    test('should not create PR when content is unchanged', async () => {
      const content = '# CODEOWNERS\n* @owner/team';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      // File exists with same content
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-789',
          content: Buffer.from(content).toString('base64')
        }
      });

      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS',
        '.github/CODEOWNERS',
        'chore: update CODEOWNERS',
        false
      );

      expect(result.success).toBe(true);
      expect(result.codeowners).toBe('unchanged');
      expect(result.message).toContain('already up to date');
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should support different target paths', async () => {
      const testContent = '# CODEOWNERS\n* @owner/team';

      setMockFileContent(testContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      mockOctokit.rest.git.getRef.mockRejectedValueOnce({ status: 404 }).mockResolvedValueOnce({
        data: { object: { sha: 'abc123' } }
      });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: {
          number: 44,
          html_url: 'https://github.com/owner/repo/pull/44'
        }
      });

      // Test root CODEOWNERS path
      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS',
        'CODEOWNERS',
        'chore: add CODEOWNERS',
        false
      );

      expect(result.success).toBe(true);
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'CODEOWNERS'
        })
      );
    });

    test('should reject invalid target path', async () => {
      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS',
        '.github/invalid/CODEOWNERS',
        'chore: add CODEOWNERS',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid CODEOWNERS target path');
      expect(result.error).toContain('.github/CODEOWNERS');
      expect(result.error).toContain('CODEOWNERS');
      expect(result.error).toContain('docs/CODEOWNERS');
    });

    test('should handle dry-run mode', async () => {
      const newContent = '# CODEOWNERS\n* @owner/team';

      setMockFileContent(newContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main'
        }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({
        status: 404
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: []
      });

      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS',
        '.github/CODEOWNERS',
        'chore: add CODEOWNERS',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.codeowners).toBe('would-create');
      expect(result.dryRun).toBe(true);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle invalid repository format', async () => {
      const result = await syncCodeowners(
        mockOctokit,
        'invalid-repo-format',
        './CODEOWNERS',
        '.github/CODEOWNERS',
        'chore: update CODEOWNERS',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle missing CODEOWNERS file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './nonexistent-codeowners',
        '.github/CODEOWNERS',
        'chore: update CODEOWNERS',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read file at');
      expect(result.error).toContain('CODEOWNERS');
    });

    test('should handle API errors', async () => {
      setMockFileContent('# CODEOWNERS\n* @owner/team');

      mockOctokit.rest.repos.get.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS',
        '.github/CODEOWNERS',
        'chore: update CODEOWNERS',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync CODEOWNERS');
    });

    test('should apply template variables when provided', async () => {
      const templateContent = '* {{default_team}}\n/src/ {{code_reviewers}}';

      setMockFileContent(templateContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // File does not exist
      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });

      // No existing PRs
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      // Branch doesn't exist
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 42, html_url: 'https://github.com/owner/repo/pull/42' }
      });

      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS.template',
        '.github/CODEOWNERS',
        'chore: update CODEOWNERS',
        false,
        '',
        { default_team: '@org/team-a', code_reviewers: '@org/leads' }
      );

      expect(result.success).toBe(true);

      // Verify the content was transformed
      const createFileCall = mockOctokit.rest.repos.createOrUpdateFileContents.mock.calls[0][0];
      const committedContent = Buffer.from(createFileCall.content, 'base64').toString('utf8');
      expect(committedContent).toContain('@org/team-a');
      expect(committedContent).toContain('@org/leads');
      expect(committedContent).not.toContain('{{default_team}}');
      expect(committedContent).not.toContain('{{code_reviewers}}');
    });

    test('should handle template variables with whitespace', async () => {
      const templateContent = '* {{ default_team }}\n/src/ {{  code_reviewers  }}';

      setMockFileContent(templateContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 42, html_url: 'https://github.com/owner/repo/pull/42' }
      });

      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS.template',
        '.github/CODEOWNERS',
        'chore: update CODEOWNERS',
        false,
        '',
        { default_team: '@org/team-a', code_reviewers: '@org/leads' }
      );

      expect(result.success).toBe(true);

      const createFileCall = mockOctokit.rest.repos.createOrUpdateFileContents.mock.calls[0][0];
      const committedContent = Buffer.from(createFileCall.content, 'base64').toString('utf8');
      expect(committedContent).toContain('@org/team-a');
      expect(committedContent).toContain('@org/leads');
    });

    test('should not transform content when no template variables provided', async () => {
      const staticContent = '* @org/team-a\n/src/ @org/leads';

      setMockFileContent(staticContent);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockRejectedValue({ status: 404 });
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });
      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 42, html_url: 'https://github.com/owner/repo/pull/42' }
      });

      // Call without template variables
      const result = await syncCodeowners(
        mockOctokit,
        'owner/repo',
        './CODEOWNERS',
        '.github/CODEOWNERS',
        'chore: update CODEOWNERS',
        false
      );

      expect(result.success).toBe(true);

      const createFileCall = mockOctokit.rest.repos.createOrUpdateFileContents.mock.calls[0][0];
      const committedContent = Buffer.from(createFileCall.content, 'base64').toString('utf8');
      expect(committedContent).toContain('@org/team-a');
      expect(committedContent).toContain('@org/leads');
    });
  });

  describe('replaceTemplateVariables', () => {
    test('should replace single variable', () => {
      const content = '* {{team}}';
      const result = replaceTemplateVariables(content, { team: '@org/my-team' });
      expect(result).toBe('* @org/my-team');
    });

    test('should replace multiple variables', () => {
      const content = '* {{default_team}}\n/src/ {{code_team}}\n/docs/ {{docs_team}}';
      const result = replaceTemplateVariables(content, {
        default_team: '@org/team-a',
        code_team: '@org/devs',
        docs_team: '@org/writers'
      });
      expect(result).toBe('* @org/team-a\n/src/ @org/devs\n/docs/ @org/writers');
    });

    test('should replace same variable multiple times', () => {
      const content = '* {{team}}\n/src/ {{team}}\n/api/ {{team}}';
      const result = replaceTemplateVariables(content, { team: '@org/my-team' });
      expect(result).toBe('* @org/my-team\n/src/ @org/my-team\n/api/ @org/my-team');
    });

    test('should handle whitespace in variable brackets', () => {
      const content = '* {{ team }}\n/src/ {{  team  }}';
      const result = replaceTemplateVariables(content, { team: '@org/my-team' });
      expect(result).toBe('* @org/my-team\n/src/ @org/my-team');
    });

    test('should handle variable names with regex special characters', () => {
      // Variable names with special regex chars should be escaped properly
      const content = '* {{team.name}}\n/src/ {{team[1]}}';
      const result = replaceTemplateVariables(content, {
        'team.name': '@org/dotted-team',
        'team[1]': '@org/bracketed-team'
      });
      expect(result).toBe('* @org/dotted-team\n/src/ @org/bracketed-team');
    });

    test('should handle variable values with special replacement patterns', () => {
      // Values with $&, $1, $$ etc. should be treated as literal strings
      const content = '* {{team}}';
      const result = replaceTemplateVariables(content, { team: '$& Team $1 $$' });
      expect(result).toBe('* $& Team $1 $$');
    });

    test('should return original content when vars is null', () => {
      const content = '* {{team}}';
      const result = replaceTemplateVariables(content, null);
      expect(result).toBe('* {{team}}');
    });

    test('should return original content when vars is undefined', () => {
      const content = '* {{team}}';
      const result = replaceTemplateVariables(content, undefined);
      expect(result).toBe('* {{team}}');
    });

    test('should return original content when vars is empty object', () => {
      const content = '* {{team}}';
      const result = replaceTemplateVariables(content, {});
      expect(result).toBe('* {{team}}');
    });

    test('should not replace undefined variables', () => {
      const content = '* {{team}}\n/src/ {{other}}';
      const result = replaceTemplateVariables(content, { team: '@org/my-team' });
      expect(result).toBe('* @org/my-team\n/src/ {{other}}');
    });

    test('should handle complex CODEOWNERS content', () => {
      const content = `# CODEOWNERS file
# Default owners for everything
* {{default_team}}

# Frontend code
/src/components/ {{frontend_team}}
/src/styles/ {{frontend_team}}

# Backend code
/src/api/ {{backend_team}}
/src/services/ {{backend_team}}

# Documentation
/docs/ {{docs_team}}
*.md {{docs_team}}`;

      const result = replaceTemplateVariables(content, {
        default_team: '@org/all-devs',
        frontend_team: '@org/frontend @org/ux-team',
        backend_team: '@org/backend',
        docs_team: '@org/tech-writers'
      });

      expect(result).toContain('* @org/all-devs');
      expect(result).toContain('/src/components/ @org/frontend @org/ux-team');
      expect(result).toContain('/src/api/ @org/backend');
      expect(result).toContain('/docs/ @org/tech-writers');
      expect(result).not.toContain('{{');
    });
  });

  describe('syncPackageJson', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
    });

    test('should update scripts when they differ', async () => {
      const sourcePackageJson = {
        name: 'source-package',
        scripts: {
          test: 'jest',
          lint: 'eslint .'
        }
      };
      const existingPackageJson = {
        name: 'target-package',
        version: '1.0.0',
        scripts: {
          test: 'mocha'
        }
      };

      setMockFileContent(JSON.stringify(sourcePackageJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-456',
          content: Buffer.from(JSON.stringify(existingPackageJson)).toString('base64')
        }
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 43, html_url: 'https://github.com/owner/repo/pull/43' }
      });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('updated');
      expect(result.prNumber).toBe(43);
      expect(result.changes).toHaveLength(1);
      expect(result.changes[0].field).toBe('scripts');

      // Verify the committed content preserves existing fields
      const call = mockOctokit.rest.repos.createOrUpdateFileContents.mock.calls[0][0];
      const committedContent = JSON.parse(Buffer.from(call.content, 'base64').toString('utf8'));
      expect(committedContent.name).toBe('target-package');
      expect(committedContent.version).toBe('1.0.0');
      expect(committedContent.scripts.test).toBe('jest');
      expect(committedContent.scripts.lint).toBe('eslint .');
    });

    test('should update engines when they differ', async () => {
      const sourcePackageJson = {
        name: 'source-package',
        engines: {
          node: '>=22.0.0',
          npm: '>=10.0.0'
        }
      };
      const existingPackageJson = {
        name: 'target-package',
        version: '1.0.0',
        engines: {
          node: '>=20.0.0'
        }
      };

      setMockFileContent(JSON.stringify(sourcePackageJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-engines',
          content: Buffer.from(JSON.stringify(existingPackageJson)).toString('base64')
        }
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 44, html_url: 'https://github.com/owner/repo/pull/44' }
      });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        false, // syncScripts
        true, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('updated');
      expect(result.prNumber).toBe(44);
      expect(result.changes).toHaveLength(1);
      expect(result.changes[0].field).toBe('engines');

      // Verify the committed content preserves existing fields and has new engines
      const call = mockOctokit.rest.repos.createOrUpdateFileContents.mock.calls[0][0];
      const committedContent = JSON.parse(Buffer.from(call.content, 'base64').toString('utf8'));
      expect(committedContent.name).toBe('target-package');
      expect(committedContent.version).toBe('1.0.0');
      expect(committedContent.engines.node).toBe('>=22.0.0');
      expect(committedContent.engines.npm).toBe('>=10.0.0');
    });

    test('should update both scripts and engines when both are enabled', async () => {
      const sourcePackageJson = {
        scripts: { test: 'jest' },
        engines: { node: '>=22.0.0' }
      };
      const existingPackageJson = {
        scripts: { test: 'mocha' },
        engines: { node: '>=20.0.0' }
      };

      setMockFileContent(JSON.stringify(sourcePackageJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-both',
          content: Buffer.from(JSON.stringify(existingPackageJson)).toString('base64')
        }
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      mockOctokit.rest.git.getRef
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ data: { object: { sha: 'abc123' } } });

      mockOctokit.rest.git.createRef.mockResolvedValue({});
      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({});
      mockOctokit.rest.pulls.create.mockResolvedValue({
        data: { number: 45, html_url: 'https://github.com/owner/repo/pull/45' }
      });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        true, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('updated');
      expect(result.changes).toHaveLength(2);
      expect(result.changes.map(c => c.field)).toContain('scripts');
      expect(result.changes.map(c => c.field)).toContain('engines');
    });

    test('should not create PR when content is unchanged', async () => {
      const packageJson = {
        name: 'test-package',
        scripts: { test: 'jest' }
      };

      setMockFileContent(JSON.stringify(packageJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-789',
          content: Buffer.from(JSON.stringify(packageJson)).toString('base64')
        }
      });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('unchanged');
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should update existing PR when content differs', async () => {
      const sourcePackageJson = { scripts: { test: 'jest' } };
      const existingPackageJson = { scripts: { test: 'mocha' } };
      const prBranchPackageJson = { scripts: { test: 'old-test' } };

      setMockFileContent(JSON.stringify(sourcePackageJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // First call: get existing package.json from default branch
      // Second call: get package.json from PR branch
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-111',
            content: Buffer.from(JSON.stringify(existingPackageJson)).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'pr-file-sha-111',
            content: Buffer.from(JSON.stringify(prBranchPackageJson)).toString('base64')
          }
        });

      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [{ number: 50, html_url: 'https://github.com/owner/repo/pull/50' }]
      });

      mockOctokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
        data: { commit: { sha: 'updated-sha' } }
      });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('pr-updated');
      expect(result.prNumber).toBe(50);
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).toHaveBeenCalledWith(
        expect.objectContaining({
          branch: 'package-json-sync',
          sha: 'pr-file-sha-111'
        })
      );
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should report pr-up-to-date when PR exists with same content', async () => {
      const sourcePackageJson = { scripts: { test: 'jest' } };
      const existingPackageJson = { scripts: { test: 'mocha' } };
      // PR branch already has the source scripts
      const prBranchPackageJson = { scripts: { test: 'jest' } };

      setMockFileContent(JSON.stringify(sourcePackageJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // First call: get existing package.json from default branch (different from source)
      // Second call: get package.json from PR branch (same as source)
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(JSON.stringify(existingPackageJson)).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'pr-file-sha',
            content: Buffer.from(JSON.stringify(prBranchPackageJson)).toString('base64')
          }
        });

      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [{ number: 50, html_url: 'https://github.com/owner/repo/pull/50' }]
      });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('pr-up-to-date');
      expect(result.prNumber).toBe(50);
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should handle dry-run mode', async () => {
      const sourcePackageJson = { scripts: { test: 'jest' } };
      const existingPackageJson = { scripts: { test: 'mocha' } };

      setMockFileContent(JSON.stringify(sourcePackageJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-222',
          content: Buffer.from(JSON.stringify(existingPackageJson)).toString('base64')
        }
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('would-update');
      expect(result.dryRun).toBe(true);
      expect(result.changes).toHaveLength(1);
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should return would-update-pr in dry-run mode when PR exists and needs update', async () => {
      const sourcePackageJson = { scripts: { test: 'jest' } };
      const existingPackageJson = { scripts: { test: 'mocha' } };
      const prBranchPackageJson = { scripts: { test: 'old-test' } };

      setMockFileContent(JSON.stringify(sourcePackageJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // First call: get existing package.json from default branch
      // Second call: get package.json from PR branch (different from source, needs update)
      mockOctokit.rest.repos.getContent
        .mockResolvedValueOnce({
          data: {
            sha: 'file-sha-default',
            content: Buffer.from(JSON.stringify(existingPackageJson)).toString('base64')
          }
        })
        .mockResolvedValueOnce({
          data: {
            sha: 'pr-file-sha',
            content: Buffer.from(JSON.stringify(prBranchPackageJson)).toString('base64')
          }
        });

      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [{ number: 50, html_url: 'https://github.com/owner/repo/pull/50' }]
      });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        true // dry-run
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('would-update-pr');
      expect(result.prNumber).toBe(50);
      expect(result.dryRun).toBe(true);
      expect(mockOctokit.rest.repos.createOrUpdateFileContents).not.toHaveBeenCalled();
      expect(mockOctokit.rest.git.createRef).not.toHaveBeenCalled();
      expect(mockOctokit.rest.pulls.create).not.toHaveBeenCalled();
    });

    test('should fail when package.json does not exist in target repo', async () => {
      setMockFileContent(JSON.stringify({ scripts: {} }));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      const error = new Error('Not Found');
      error.status = 404;
      mockOctokit.rest.repos.getContent.mockRejectedValue(error);

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('does not exist');
    });

    test('should fail when neither syncScripts nor syncEngines is enabled', async () => {
      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        false, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('At least one of syncScripts or syncEngines must be enabled');
    });

    test('should handle invalid repository format', async () => {
      const result = await syncPackageJson(
        mockOctokit,
        'invalid-repo-format',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid repository format');
    });

    test('should handle missing source package.json file', async () => {
      mockFs.readFileSync.mockImplementation(() => {
        throw new Error('ENOENT: no such file or directory');
      });

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './nonexistent.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to read or parse package.json');
    });

    test('should handle API errors', async () => {
      setMockFileContent(JSON.stringify({ scripts: {} }));

      mockOctokit.rest.repos.get.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true, // syncScripts
        false, // syncEngines
        'chore: update package.json',
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to sync package.json');
    });
  });

  describe('pr-up-to-date status handling in summary', () => {
    test('should show pending merge message for dependabot when PR is up-to-date', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'dependabot-yml': './dependabot.yml'
        };
        return inputs[name] || '';
      });

      // Mock repo settings
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      // Mock dependabot.yml source content
      const sourceContent = 'version: 2\nupdates: []';
      setMockFileContent(sourceContent);

      // For pr-up-to-date: default branch has DIFFERENT content, PR branch has SAME content
      const oldDefaultBranchContent = 'version: 2\nupdates: [old]';
      mockOctokit.rest.repos.getContent.mockImplementation(async ({ ref }) => {
        if (ref === 'dependabot-yml-sync') {
          // PR branch has the latest content (matches source)
          return {
            data: {
              content: Buffer.from(sourceContent).toString('base64'),
              sha: 'pr-branch-sha'
            }
          };
        }
        // Default branch (main) has old/different content
        return {
          data: {
            content: Buffer.from(oldDefaultBranchContent).toString('base64'),
            sha: 'default-branch-sha'
          }
        };
      });

      // Mock existing open PR for this branch
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 42,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo1/pull/42'
          }
        ]
      });

      await run();

      // Verify the summary table shows the pending merge message
      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('up-to-date (pending merge)');
      expect(repoRow[2]).toContain('<a href="https://github.com/owner/repo1/pull/42">PR #42</a>');
    });

    test('should show pending merge message for workflow files when PR is up-to-date', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'workflow-files': './workflow.yml'
        };
        return inputs[name] || '';
      });

      // Mock repo settings
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      // Mock workflow file source content
      const sourceContent = 'name: test\non: push';
      setMockFileContent(sourceContent);

      // For pr-up-to-date: default branch has DIFFERENT content, PR branch has SAME content
      const oldDefaultBranchContent = 'name: old\non: push';
      mockOctokit.rest.repos.getContent.mockImplementation(async ({ ref }) => {
        if (ref === 'workflow-files-sync') {
          // PR branch has the latest content (matches source)
          return {
            data: {
              content: Buffer.from(sourceContent).toString('base64'),
              sha: 'pr-branch-sha'
            }
          };
        }
        // Default branch (main) has old/different content
        return {
          data: {
            content: Buffer.from(oldDefaultBranchContent).toString('base64'),
            sha: 'default-branch-sha'
          }
        };
      });

      // Mock existing open PR for this branch
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 99,
            html_url: 'https://github.com/owner/repo1/pull/99'
          }
        ]
      });

      await run();

      // Verify the summary table shows the pending merge message
      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('up-to-date (pending merge)');
      expect(repoRow[2]).toContain('<a href="https://github.com/owner/repo1/pull/99">PR #99</a>');
    });

    test('should identify pr-up-to-date as reportable change (not no-changes-needed)', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'dependabot-yml': './dependabot.yml'
        };
        return inputs[name] || '';
      });

      // Mock repo settings - all match so no settings changes
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      // Mock dependabot.yml source content
      const sourceContent = 'version: 2\nupdates: []';
      setMockFileContent(sourceContent);

      // For pr-up-to-date: default branch has DIFFERENT content, PR branch has SAME content
      const oldDefaultBranchContent = 'version: 2\nupdates: [old]';
      mockOctokit.rest.repos.getContent.mockImplementation(async ({ ref }) => {
        if (ref === 'dependabot-yml-sync') {
          // PR branch has the latest content (matches source)
          return {
            data: {
              content: Buffer.from(sourceContent).toString('base64'),
              sha: 'pr-branch-sha'
            }
          };
        }
        // Default branch (main) has old/different content
        return {
          data: {
            content: Buffer.from(oldDefaultBranchContent).toString('base64'),
            sha: 'default-branch-sha'
          }
        };
      });

      // Mock existing open PR with same content (pr-up-to-date scenario)
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 42,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo1/pull/42'
          }
        ]
      });

      await run();

      // The summary should NOT show "No changes needed" - it should show the pending PR
      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      // Should show the pending merge message, NOT "No changes needed"
      expect(repoRow[2]).not.toBe('No changes needed');
      expect(repoRow[2]).toContain('up-to-date (pending merge)');
      expect(repoRow[2]).toContain('<a href="https://github.com/owner/repo1/pull/42">PR #42</a>');
    });

    test('should classify pure pr-up-to-date repos as pending (not changed)', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'dependabot-yml': './dependabot.yml'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      const sourceContent = 'version: 2\nupdates: []';
      setMockFileContent(sourceContent);

      const oldDefaultBranchContent = 'version: 2\nupdates: [old]';
      mockOctokit.rest.repos.getContent.mockImplementation(async ({ ref }) => {
        if (ref === 'dependabot-yml-sync') {
          return {
            data: {
              content: Buffer.from(sourceContent).toString('base64'),
              sha: 'pr-branch-sha'
            }
          };
        }
        return {
          data: {
            content: Buffer.from(oldDefaultBranchContent).toString('base64'),
            sha: 'default-branch-sha'
          }
        };
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 77,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo1/pull/77'
          }
        ]
      });

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('pending-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '1');

      // Summary table shows 🔄 Pending status
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow[1]).toBe('🔄 Pending');
    });

    test('should classify mixed repo (real change + pr-up-to-date) as changed, not pending', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'dependabot-yml': './dependabot.yml',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      // Settings differ → real CHANGED sub-result
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: false,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      mockOctokit.rest.repos.update.mockResolvedValue({});

      const sourceContent = 'version: 2\nupdates: []';
      setMockFileContent(sourceContent);
      const oldDefaultBranchContent = 'version: 2\nupdates: [old]';
      mockOctokit.rest.repos.getContent.mockImplementation(async ({ ref }) => {
        if (ref === 'dependabot-yml-sync') {
          return {
            data: { content: Buffer.from(sourceContent).toString('base64'), sha: 'pr-branch-sha' }
          };
        }
        return {
          data: { content: Buffer.from(oldDefaultBranchContent).toString('base64'), sha: 'default-branch-sha' }
        };
      });
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [{ number: 88, user: { login: 'bot-user' }, html_url: 'https://github.com/owner/repo1/pull/88' }]
      });

      await run();

      // Mixed → counted as changed, not pending
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('pending-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '0');

      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow[1]).toBe('✅ Changed');
    });

    test('should set pending-repositories output to 0 when no pending repos', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });
      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('pending-repositories', '0');
    });
  });

  describe('would-update-pr status handling in summary', () => {
    test('should show existing PR link for copilot-instructions in dry-run when PR exists and needs update', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'copilot-instructions-md': './copilot-instructions.md',
          'dry-run': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      const sourceContent = '# Copilot Instructions\n\nUpdated content.';
      setMockFileContent(sourceContent);

      const oldDefaultContent = '# Copilot Instructions\n\nOld content.';
      const oldPrBranchContent = '# Copilot Instructions\n\nStale PR content.';
      mockOctokit.rest.repos.getContent.mockImplementation(async ({ ref }) => {
        if (ref === 'copilot-instructions-md-sync') {
          return {
            data: {
              content: Buffer.from(oldPrBranchContent).toString('base64'),
              sha: 'pr-branch-sha'
            }
          };
        }
        return {
          data: {
            content: Buffer.from(oldDefaultContent).toString('base64'),
            sha: 'default-branch-sha'
          }
        };
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 51,
            html_url: 'https://github.com/owner/repo1/pull/51'
          }
        ]
      });

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow).toBeDefined();
      expect(repoRow[2]).toContain('Would update');
      expect(repoRow[2]).toContain('copilot-instructions.md');
    });
  });

  describe('changed/unchanged counts and summary status', () => {
    test('should output changed and unchanged counts when some repos have changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      // repo1: has a change (squash merge differs)
      mockOctokit.rest.repos.get.mockResolvedValueOnce({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: false,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      // repo2: no change (squash merge already true)
      mockOctokit.rest.repos.get.mockResolvedValueOnce({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('updated-repositories', '2');
      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('failed-repositories', '0');
    });

    test('should show Changed status in summary table for repos with changes', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      // repo1: has a change
      mockOctokit.rest.repos.get.mockResolvedValueOnce({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: false,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      // repo2: no change
      mockOctokit.rest.repos.get.mockResolvedValueOnce({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      mockOctokit.rest.repos.update.mockResolvedValue({});

      await run();

      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repo1Row = tableCall.find(row => row[0] === 'owner/repo1');
      const repo2Row = tableCall.find(row => row[0] === 'owner/repo2');

      expect(repo1Row[1]).toBe('\u2705 Changed');
      expect(repo2Row[1]).toBe('\u2796 No changes');
    });

    test('should output correct counts in dry-run mode', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1,owner/repo2',
          'allow-squash-merge': 'true',
          'dry-run': 'true'
        };
        return inputs[name] || '';
      });

      // repo1: would change
      mockOctokit.rest.repos.get.mockResolvedValueOnce({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: false,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });
      // repo2: no change needed
      mockOctokit.rest.repos.get.mockResolvedValueOnce({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '1');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '1');

      // Verify summary table status strings in dry-run
      expect(mockCore.summary.addTable).toHaveBeenCalled();
      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repo1Row = tableCall.find(row => row[0] === 'owner/repo1');
      const repo2Row = tableCall.find(row => row[0] === 'owner/repo2');

      expect(repo1Row[1]).toBe('\u2705 Changed');
      expect(repo2Row[1]).toBe('\u2796 No changes');
    });

    test('should show all repos as unchanged when no changes needed', async () => {
      mockCore.getInput.mockImplementation(name => {
        const inputs = {
          'github-token': 'test-token',
          repositories: 'owner/repo1',
          'allow-squash-merge': 'true'
        };
        return inputs[name] || '';
      });

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: {
          default_branch: 'main',
          permissions: { admin: true },
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
          delete_branch_on_merge: false,
          allow_auto_merge: false,
          allow_update_branch: false
        }
      });

      await run();

      expect(mockCore.setOutput).toHaveBeenCalledWith('changed-repositories', '0');
      expect(mockCore.setOutput).toHaveBeenCalledWith('unchanged-repositories', '1');

      const tableCall = mockCore.summary.addTable.mock.calls[0][0];
      const repoRow = tableCall.find(row => row[0] === 'owner/repo1');
      expect(repoRow[1]).toBe('\u2796 No changes');
      expect(repoRow[2]).toBe('No changes needed');
    });
  });

  describe('closeStaleActionPrs', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.update.mockClear();
      mockOctokit.rest.issues.createComment.mockClear();
      mockOctokit.rest.git.deleteRef.mockClear();
    });

    test('should return null when no stale PRs exist', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({ data: [] });

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, 'bot-user');

      expect(result).toBeNull();
      expect(mockOctokit.rest.pulls.list).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        state: 'open',
        head: 'owner:dependabot-yml-sync',
        per_page: 100
      });
      expect(mockOctokit.rest.pulls.update).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createComment).not.toHaveBeenCalled();
    });

    test('should close stale PR when source matches target', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 42,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo/pull/42',
            commits: 1
          }
        ]
      });
      mockOctokit.rest.issues.createComment.mockResolvedValue({});
      mockOctokit.rest.pulls.update.mockResolvedValue({});
      mockOctokit.rest.git.deleteRef.mockResolvedValue({});

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, 'bot-user');

      expect(result).toEqual({
        action: 'closed',
        prNumber: 42,
        prUrl: 'https://github.com/owner/repo/pull/42',
        message: 'Closed stale PR #42 (source matches target)'
      });
      expect(mockOctokit.rest.issues.createComment).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        issue_number: 42,
        body: 'Closing: the source file has been reverted to match the current target. This PR is no longer needed.'
      });
      expect(mockOctokit.rest.pulls.update).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        pull_number: 42,
        state: 'closed'
      });
      expect(mockOctokit.rest.git.deleteRef).toHaveBeenCalledWith({
        owner: 'owner',
        repo: 'repo',
        ref: 'heads/dependabot-yml-sync'
      });
    });

    test('should warn instead of closing when PR author does not match', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 42,
            user: { login: 'other-user' },
            html_url: 'https://github.com/owner/repo/pull/42',
            commits: 1
          }
        ]
      });

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, 'bot-user');

      expect(result.action).toBe('warned');
      expect(result.prNumber).toBe(42);
      expect(result.message).toContain('other-user');
      expect(result.message).toContain('bot-user');
      expect(mockOctokit.rest.pulls.update).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createComment).not.toHaveBeenCalled();
    });

    test('should report would-close in dry-run mode', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 42,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo/pull/42',
            commits: 1
          }
        ]
      });

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', true, 'bot-user');

      expect(result).toEqual({
        action: 'would-close',
        prNumber: 42,
        prUrl: 'https://github.com/owner/repo/pull/42',
        message: 'Would close stale PR #42 (source matches target)'
      });
      expect(mockOctokit.rest.pulls.update).not.toHaveBeenCalled();
      expect(mockOctokit.rest.issues.createComment).not.toHaveBeenCalled();
    });

    test('should handle branch deletion failure gracefully', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 42,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo/pull/42',
            commits: 1
          }
        ]
      });
      mockOctokit.rest.issues.createComment.mockResolvedValue({});
      mockOctokit.rest.pulls.update.mockResolvedValue({});
      mockOctokit.rest.git.deleteRef.mockRejectedValue(new Error('Branch not found'));

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, 'bot-user');

      expect(result.action).toBe('closed');
      expect(result.prNumber).toBe(42);
      // Should still succeed even if branch deletion fails
      expect(mockOctokit.rest.pulls.update).toHaveBeenCalled();
    });

    test('should return null when API call fails', async () => {
      mockOctokit.rest.pulls.list.mockRejectedValue(new Error('API error'));

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, 'bot-user');

      expect(result).toBeNull();
      expect(mockCore.warning).toHaveBeenCalledWith(expect.stringContaining('Could not check for stale PRs'));
    });

    test('should skip stale PR check when authenticatedLogin is empty', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 10,
            user: { login: 'any-user' },
            html_url: 'https://github.com/owner/repo/pull/10',
            commits: 1
          }
        ]
      });

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, '');

      expect(result).toBeNull();
      expect(mockOctokit.rest.pulls.update).not.toHaveBeenCalled();
    });

    test('should close PR when authenticatedLogin is a GitHub App bot login', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 10,
            user: { login: 'my-app[bot]' },
            html_url: 'https://github.com/owner/repo/pull/10',
            commits: 1
          }
        ]
      });
      mockOctokit.rest.issues.createComment.mockResolvedValue({});
      mockOctokit.rest.pulls.update.mockResolvedValue({});
      mockOctokit.rest.git.deleteRef.mockResolvedValue({});

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, 'my-app[bot]');

      expect(result.action).toBe('closed');
      expect(result.prNumber).toBe(10);
    });

    test('should close all matching PRs from same author and delete branch', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          { number: 10, user: { login: 'bot-user' }, html_url: 'https://github.com/owner/repo/pull/10', commits: 1 },
          { number: 11, user: { login: 'bot-user' }, html_url: 'https://github.com/owner/repo/pull/11', commits: 1 }
        ]
      });
      mockOctokit.rest.issues.createComment.mockResolvedValue({});
      mockOctokit.rest.pulls.update.mockResolvedValue({});
      mockOctokit.rest.git.deleteRef.mockResolvedValue({});

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, 'bot-user');

      expect(mockOctokit.rest.pulls.update).toHaveBeenCalledTimes(2);
      expect(mockOctokit.rest.issues.createComment).toHaveBeenCalledTimes(2);
      expect(mockOctokit.rest.git.deleteRef).toHaveBeenCalled();
      expect(result.action).toBe('closed');
      expect(result.prNumber).toBe(11);
    });

    test('should not delete branch when some PRs are from different authors', async () => {
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          { number: 10, user: { login: 'bot-user' }, html_url: 'https://github.com/owner/repo/pull/10', commits: 1 },
          { number: 11, user: { login: 'human-user' }, html_url: 'https://github.com/owner/repo/pull/11', commits: 1 }
        ]
      });
      mockOctokit.rest.issues.createComment.mockResolvedValue({});
      mockOctokit.rest.pulls.update.mockResolvedValue({});

      const result = await closeStaleActionPrs(mockOctokit, 'owner/repo', 'dependabot-yml-sync', false, 'bot-user');

      // Should close PR #10 (bot-user) but warn on #11 (human-user)
      expect(mockOctokit.rest.pulls.update).toHaveBeenCalledTimes(1);
      expect(mockOctokit.rest.git.deleteRef).not.toHaveBeenCalled();
      // Prefer closed result over warned
      expect(result.action).toBe('closed');
      expect(result.prNumber).toBe(10);
    });
  });

  describe('syncDependabotYml - stale PR closing', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.git.deleteRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
      mockOctokit.rest.pulls.update.mockClear();
      mockOctokit.rest.issues.createComment.mockClear();
    });

    test('should close stale PR when content is unchanged and stale PR exists', async () => {
      const content =
        'version: 2\nupdates:\n  - package-ecosystem: "npm"\n    directory: "/"\n    schedule:\n      interval: "weekly"';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      // File exists with same content (unchanged)
      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha-789',
          content: Buffer.from(content).toString('base64')
        }
      });

      // Stale PR exists on the sync branch
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 5,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo/pull/5',
            commits: 1
          }
        ]
      });
      mockOctokit.rest.issues.createComment.mockResolvedValue({});
      mockOctokit.rest.pulls.update.mockResolvedValue({});
      mockOctokit.rest.git.deleteRef.mockResolvedValue({});

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false,
        'bot-user'
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('stale-pr-closed');
      expect(result.prNumber).toBe(5);
      expect(result.message).toContain('Closed stale PR #5');
      expect(mockOctokit.rest.pulls.update).toHaveBeenCalledWith(
        expect.objectContaining({ pull_number: 5, state: 'closed' })
      );
      expect(mockOctokit.rest.issues.createComment).toHaveBeenCalledWith(expect.objectContaining({ issue_number: 5 }));
    });

    test('should report would-close in dry-run when content is unchanged and stale PR exists', async () => {
      const content = 'version: 2\nupdates: []';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha',
          content: Buffer.from(content).toString('base64')
        }
      });

      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 7,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo/pull/7',
            commits: 1
          }
        ]
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        true,
        'bot-user'
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('would-close-stale-pr');
      expect(result.prNumber).toBe(7);
      expect(mockOctokit.rest.pulls.update).not.toHaveBeenCalled();
    });

    test('should warn about stale PR from different author and return unchanged', async () => {
      const content = 'version: 2\nupdates: []';

      setMockFileContent(content);

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha',
          content: Buffer.from(content).toString('base64')
        }
      });

      // Stale PR from a different user
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 8,
            user: { login: 'other-user' },
            html_url: 'https://github.com/owner/repo/pull/8',
            commits: 1
          }
        ]
      });

      const result = await syncDependabotYml(
        mockOctokit,
        'owner/repo',
        './dependabot.yml',
        'chore: update dependabot.yml',
        false,
        'bot-user'
      );

      expect(result.success).toBe(true);
      expect(result.dependabotYml).toBe('unchanged');
      expect(result.stalePrWarning).toBeDefined();
      expect(result.stalePrWarning.action).toBe('warned');
      expect(result.stalePrWarning.prNumber).toBe(8);
      expect(mockOctokit.rest.pulls.update).not.toHaveBeenCalled();
    });
  });

  describe('syncPackageJson - stale PR closing', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockOctokit.rest.repos.get.mockClear();
      mockOctokit.rest.repos.getContent.mockClear();
      mockOctokit.rest.repos.createOrUpdateFileContents.mockClear();
      mockOctokit.rest.git.getRef.mockClear();
      mockOctokit.rest.git.createRef.mockClear();
      mockOctokit.rest.git.updateRef.mockClear();
      mockOctokit.rest.git.deleteRef.mockClear();
      mockOctokit.rest.pulls.list.mockClear();
      mockOctokit.rest.pulls.create.mockClear();
      mockOctokit.rest.pulls.update.mockClear();
      mockOctokit.rest.issues.createComment.mockClear();
    });

    test('should close stale PR when package.json is unchanged and stale PR exists', async () => {
      const sourceJson = { name: 'test', scripts: { build: 'tsc' } };
      const existingJson = { name: 'test', scripts: { build: 'tsc' } };

      setMockFileContent(JSON.stringify(sourceJson));

      mockOctokit.rest.repos.get.mockResolvedValue({
        data: { default_branch: 'main' }
      });

      mockOctokit.rest.repos.getContent.mockResolvedValue({
        data: {
          sha: 'file-sha',
          content: Buffer.from(JSON.stringify(existingJson)).toString('base64')
        }
      });

      // Stale PR exists on the sync branch
      mockOctokit.rest.pulls.list.mockResolvedValue({
        data: [
          {
            number: 15,
            user: { login: 'bot-user' },
            html_url: 'https://github.com/owner/repo/pull/15',
            commits: 1
          }
        ]
      });
      mockOctokit.rest.issues.createComment.mockResolvedValue({});
      mockOctokit.rest.pulls.update.mockResolvedValue({});
      mockOctokit.rest.git.deleteRef.mockResolvedValue({});

      const result = await syncPackageJson(
        mockOctokit,
        'owner/repo',
        './package.json',
        true,
        false,
        'chore: update package.json',
        false,
        'bot-user'
      );

      expect(result.success).toBe(true);
      expect(result.packageJson).toBe('stale-pr-closed');
      expect(result.prNumber).toBe(15);
      expect(mockOctokit.rest.pulls.update).toHaveBeenCalledWith(
        expect.objectContaining({ pull_number: 15, state: 'closed' })
      );
    });
  });

  describe('getKnownRepoConfigKeys cache and error handling', () => {
    test('should cache known repo config keys across calls', async () => {
      // Reset cache to start fresh
      resetKnownRepoConfigKeysCache();

      // Setup mock that tracks calls
      let readCount = 0;
      mockFs.readFileSync.mockImplementation((filePath, _encoding) => {
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) {
          readCount++;
          return mockActionYmlContent;
        }
        return '';
      });

      // Parse repositories twice - should only read action.yml once due to caching
      setMockYamlContent({ repos: [{ repo: 'owner/repo1', 'unknown-key': true }] });
      await parseRepositories('', 'repos.yml', '', mockOctokit);

      setMockYamlContent({ repos: [{ repo: 'owner/repo2', 'another-unknown': true }] });
      await parseRepositories('', 'repos2.yml', '', mockOctokit);

      // action.yml should only be read once (cached after first call)
      expect(readCount).toBe(1);
    });

    test('should warn and fallback when action.yml cannot be read', async () => {
      // Reset cache to force re-read
      resetKnownRepoConfigKeysCache();

      // Mock fs.readFileSync to throw error for action.yml
      mockFs.readFileSync.mockImplementation((filePath, _encoding) => {
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) {
          throw new Error('ENOENT: no such file or directory');
        }
        return '';
      });

      // Parse repositories with a known key (repo) and unknown key
      setMockYamlContent({ repos: [{ repo: 'owner/repo1', 'allow-squash-merge': false }] });
      await parseRepositories('', 'repos.yml', '', mockOctokit);

      // Should warn about failing to read action.yml
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Could not read action.yml to determine valid configuration keys')
      );

      // With fallback, only 'repo' is known, so 'allow-squash-merge' should be flagged as unknown
      expect(mockCore.warning).toHaveBeenCalledWith(
        expect.stringContaining('Unknown configuration key "allow-squash-merge"')
      );
    });

    test('should reset cache when resetKnownRepoConfigKeysCache is called', async () => {
      // Setup mock that tracks calls
      let readCount = 0;
      mockFs.readFileSync.mockImplementation((filePath, _encoding) => {
        if (typeof filePath === 'string' && filePath.endsWith('action.yml')) {
          readCount++;
          return mockActionYmlContent;
        }
        return '';
      });

      // Reset and parse - should read action.yml
      resetKnownRepoConfigKeysCache();
      setMockYamlContent({ repos: [{ repo: 'owner/repo1' }] });
      await parseRepositories('', 'repos.yml', '', mockOctokit);
      expect(readCount).toBe(1);

      // Parse again without reset - should NOT read action.yml (cached)
      setMockYamlContent({ repos: [{ repo: 'owner/repo2' }] });
      await parseRepositories('', 'repos2.yml', '', mockOctokit);
      expect(readCount).toBe(1);

      // Reset and parse again - should read action.yml again
      resetKnownRepoConfigKeysCache();
      setMockYamlContent({ repos: [{ repo: 'owner/repo3' }] });
      await parseRepositories('', 'repos3.yml', '', mockOctokit);
      expect(readCount).toBe(2);
    });
  });
});
