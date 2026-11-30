/*
 * Copyright The Microcks Authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *  http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { BehaviorSubject, EMPTY, of } from 'rxjs';
import { ReadableSpan } from '@opentelemetry/sdk-trace-base';

import { LiveTracesGraphComponent } from './live-traces-graph.component';
import { TracingService } from '../../../services/tracing.service';

describe('LiveTracesGraphComponent', () => {
  let fixture: ComponentFixture<LiveTracesGraphComponent>;
  let component: LiveTracesGraphComponent;
  let initialized$: BehaviorSubject<boolean>;
  let fitView: jasmine.Spy;

  // One service with one operation => three nodes (user, service, operation).
  const tracesMap = new Map<string, ReadableSpan[][]>([['Pastry API::GET /pastries', []]]);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LiveTracesGraphComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { data: of({}) } },
        { provide: TracingService, useValue: { streamSpans: () => EMPTY, getTracesForOperation: () => EMPTY } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LiveTracesGraphComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Stand-in for the ngx-vflow component, which is only created once nodes exist.
    initialized$ = new BehaviorSubject<boolean>(false);
    fitView = jasmine.createSpy('fitView');
    (component as any).vflow = () => ({ initialized$, fitView });
  });

  it('should not fit the view before the flow is initialized', fakeAsync(() => {
    (component as any).rebuildGraph(tracesMap);
    tick(1000);

    // A hidden tab pauses animation frames and resize notifications: the flow is
    // not measured yet, fitting now would compute a NaN viewport.
    expect(fitView).not.toHaveBeenCalled();
  }));

  it('should fit the view once, after the flow becomes initialized', fakeAsync(() => {
    (component as any).rebuildGraph(tracesMap);
    tick(1000);

    initialized$.next(true);
    tick(100);

    expect(fitView).toHaveBeenCalledTimes(1);
    expect(fitView).toHaveBeenCalledWith({ duration: 300 });
  }));
});
