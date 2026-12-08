import { describe, it, expect, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ApplicationInitStatus } from '@angular/core';
import { appConfig } from './app.config';

describe('appConfig', () => {
  afterEach(() => {
    delete window.__CONDUIT_CONFIG__;
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('should start with a valid API URL', async () => {
    window.__CONDUIT_CONFIG__ = { apiUrl: 'http://localhost:8080/api' };
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const status = TestBed.inject(ApplicationInitStatus);
    await status.donePromise;
    expect(status.done).toBe(true);
  });

  it('should fail start-up, not each request, when the API URL is not a string', () => {
    window.__CONDUIT_CONFIG__ = { apiUrl: 8080 };
    localStorage['jwtToken'] = 'jwt.token.here';
    TestBed.configureTestingModule({ providers: appConfig.providers });
    expect(() => TestBed.inject(ApplicationInitStatus)).toThrow('__CONDUIT_CONFIG__.apiUrl');
  });
});
