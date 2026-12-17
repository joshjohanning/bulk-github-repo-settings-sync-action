import { jest } from '@jest/globals';

const mockCore = { info: jest.fn(), warning: jest.fn() };
const mockOctokit = { request: jest.fn() };
const mockFs = { readFileSync: jest.fn() };
const mockYaml = { load: jest.fn() };

jest.unstable_mockModule('@actions/core', () => mockCore);
jest.unstable_mockModule('fs', () => mockFs);
jest.unstable_mockModule('js-yaml', () => mockYaml);

const {
  environmentsEqual,
  normalizeDesiredEnvironment,
  normalizeExistingEnvironment,
  parseEnvironmentsConfig,
  syncEnvironments
} = await import('../src/environments.js');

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
    jest.resetAllMocks();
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
    mockFs.readFileSync.mockReturnValue('environments...');
    mockYaml.load.mockReturnValue({
      environments: [{ name: 'production', wait_timer: 10 }, { name: 'staging' }]
    });

    const result = parseEnvironmentsConfig(null, './environments.yml');
    expect(result).toEqual([{ name: 'production', wait_timer: 10 }, { name: 'staging' }]);
  });

  test('parseEnvironmentsConfig should merge inline and file (file overrides)', () => {
    mockFs.readFileSync.mockReturnValue('environments...');
    mockYaml.load.mockReturnValue({
      environments: [{ name: 'production', wait_timer: 10 }]
    });

    const result = parseEnvironmentsConfig('production, staging', './environments.yml');
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ name: 'production', wait_timer: 10 });
    expect(result[1]).toEqual({ name: 'staging', _nameOnly: true });
  });

  test('parseEnvironmentsConfig should throw for file with no environments', () => {
    mockFs.readFileSync.mockReturnValue('invalid...');
    mockYaml.load.mockReturnValue({ invalid: true });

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
