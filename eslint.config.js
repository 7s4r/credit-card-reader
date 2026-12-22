import js from '@eslint/js'
import node from 'eslint-plugin-n'
import stylistic from '@stylistic/eslint-plugin'

export default [
  js.configs.recommended,
  node.configs['flat/recommended-module'],
  {
    plugins: { '@stylistic': stylistic },
    rules: {
      '@stylistic/semi': ['error', 'never'],
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: ['const', 'let', 'var'], next: '*' },
        { blankLine: 'any', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },
        { blankLine: 'always', prev: '*', next: 'return' },
      ],
      'n/file-extension-in-import': ['error', 'always'],
    },
  },
]
