import { useEffect, useMemo } from 'react';
import { Center, Stack, Text, Group, Button } from '@mantine/core';
import { range } from 'd3-array';
import BarPlot from './barplot';
import { sampleBeta } from './betaDist';
import AudioPlot, { Mapping } from './sonification';
import { StimulusParams } from '../../../store/types';

export default function Task({ parameters }: StimulusParams<{ taskid: string, mapping: Mapping, value: number }>) {
    const trialIndex = 1;
    const mean = parameters.value;
    const n = 25;
    const SD = 15;

    const { data } = useMemo(() => {
        // generate a random sequence drawn from a Beta distribution scaled to [0, 100]
        // with mean `mean` and standard deviation `SD`, shifted so its average is exactly `mean`
        const data = sampleBeta(n, mean, SD);

        return { data };
    }, []); // fixed per trial mount

    useEffect(() => {
        console.log(data);
    }, [data]);

    return (
        <Stack style={{ width: '100%', height: '100%' }}>
            <h3 className="trialHeader">Trial number:<span id="task-index"> {trialIndex}</span></h3>
            <Center>
                <BarPlot data={data}/>
            </Center>
            <Center>
                <AudioPlot data={data} mapping={parameters.mapping} />
            </Center>
            <br/>
        </Stack>
    );
}