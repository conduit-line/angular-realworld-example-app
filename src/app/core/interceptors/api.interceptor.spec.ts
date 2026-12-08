import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../config/api-url';
import { JwtService } from '../auth/services/jwt.service';
import { UserService } from '../auth/services/user.service';
import { apiInterceptor } from './api.interceptor';
import { tokenInterceptor } from './token.interceptor';
import { errorInterceptor } from './error.interceptor';

const LOCAL_API = 'http://localhost:8080/api';

function setup(apiUrl?: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(withInterceptors([apiInterceptor, tokenInterceptor, errorInterceptor])),
      provideHttpClientTesting(),
      ...(apiUrl === undefined ? [] : [{ provide: API_URL, useValue: apiUrl }]),
    ],
  });
  return { http: TestBed.inject(HttpClient), httpMock: TestBed.inject(HttpTestingController) };
}

describe('apiInterceptor', () => {
  beforeEach(() => {
    delete window.__CONDUIT_CONFIG__;
    localStorage.clear();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    TestBed.resetTestingModule();
    localStorage.clear();
  });

  it('should send requests to the demo API when no API URL is configured', () => {
    const { http, httpMock } = setup();
    http.get('/tags').subscribe();
    httpMock.expectOne('https://api.realworld.show/api/tags').flush({ tags: [] });
  });

  it('should send requests to the configured API URL', () => {
    const { http, httpMock } = setup(LOCAL_API);
    http.get('/tags').subscribe();
    httpMock.expectOne(`${LOCAL_API}/tags`).flush({ tags: [] });
  });

  it('should read the API URL from config.js', () => {
    window.__CONDUIT_CONFIG__ = { apiUrl: `${LOCAL_API}/` };
    const { http, httpMock } = setup();
    http.get('/articles').subscribe();
    httpMock.expectOne(`${LOCAL_API}/articles`).flush({ articles: [], articlesCount: 0 });
  });

  it('should send the token header to the configured API, without credentials', () => {
    const { http, httpMock } = setup(LOCAL_API);
    TestBed.inject(JwtService).saveToken('jwt.token.here');
    http.get('/user').subscribe();
    const req = httpMock.expectOne(`${LOCAL_API}/user`);
    expect(req.request.headers.get('Authorization')).toBe('Token jwt.token.here');
    expect(req.request.withCredentials).toBe(false);
    req.flush({});
  });

  it('should not log out on a 401 from /user at the configured API', async () => {
    const { http, httpMock } = setup(LOCAL_API);
    const purgeAuth = vi.spyOn(TestBed.inject(UserService), 'purgeAuth');
    const promise = firstValueFrom(http.get('/user')).catch(err => err);
    httpMock
      .expectOne(`${LOCAL_API}/user`)
      .flush({ errors: { token: ['is missing'] } }, { status: 401, statusText: 'Unauthorized' });
    const err = await promise;
    expect(err).toEqual({ errors: { token: ['is missing'] }, status: 401 });
    expect(purgeAuth).not.toHaveBeenCalled();
  });

  it('should log out on a 401 from another endpoint at the configured API', async () => {
    const { http, httpMock } = setup(LOCAL_API);
    const purgeAuth = vi.spyOn(TestBed.inject(UserService), 'purgeAuth');
    const promise = firstValueFrom(http.get('/articles/feed')).catch(err => err);
    httpMock
      .expectOne(`${LOCAL_API}/articles/feed`)
      .flush({ errors: { token: ['is missing'] } }, { status: 401, statusText: 'Unauthorized' });
    await promise;
    expect(purgeAuth).toHaveBeenCalledTimes(1);
  });
});
