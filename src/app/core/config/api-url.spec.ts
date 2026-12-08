import { describe, it, expect, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { API_URL, DEFAULT_API_URL, resolveApiUrl } from './api-url';

describe('resolveApiUrl', () => {
  it('should default to the public demo API', () => {
    expect(DEFAULT_API_URL).toBe('https://api.realworld.show/api');
  });

  it.each([
    ['config missing', undefined],
    ['apiUrl missing', {}],
    ['apiUrl null', { apiUrl: null }],
    ['apiUrl empty', { apiUrl: '' }],
    ['apiUrl blank', { apiUrl: '   ' }],
  ])('should use the default when %s', (_, config) => {
    expect(resolveApiUrl(config)).toBe(DEFAULT_API_URL);
  });

  it('should use a custom API URL', () => {
    expect(resolveApiUrl({ apiUrl: 'http://localhost:8080/api' })).toBe('http://localhost:8080/api');
  });

  it('should remove trailing slashes', () => {
    expect(resolveApiUrl({ apiUrl: 'http://localhost:8080/api/' })).toBe('http://localhost:8080/api');
    expect(resolveApiUrl({ apiUrl: 'http://localhost:8080/api//' })).toBe('http://localhost:8080/api');
  });

  it('should trim whitespace', () => {
    expect(resolveApiUrl({ apiUrl: '  http://localhost:8080/api \n' })).toBe('http://localhost:8080/api');
  });

  it('should keep a relative URL', () => {
    expect(resolveApiUrl({ apiUrl: '/api' })).toBe('/api');
  });

  it.each([
    ['a number', 8080],
    ['an object', { url: 'http://localhost:8080/api' }],
  ])('should throw instead of falling back when apiUrl is %s', (_, apiUrl) => {
    expect(() => resolveApiUrl({ apiUrl })).toThrow('__CONDUIT_CONFIG__.apiUrl');
  });
});

describe('API_URL', () => {
  afterEach(() => {
    delete window.__CONDUIT_CONFIG__;
    TestBed.resetTestingModule();
  });

  it('should be the default when config.js did not load', () => {
    delete window.__CONDUIT_CONFIG__;
    expect(TestBed.inject(API_URL)).toBe(DEFAULT_API_URL);
  });

  it('should read apiUrl from window.__CONDUIT_CONFIG__', () => {
    window.__CONDUIT_CONFIG__ = { apiUrl: 'http://localhost:8080/api/' };
    expect(TestBed.inject(API_URL)).toBe('http://localhost:8080/api');
  });
});
